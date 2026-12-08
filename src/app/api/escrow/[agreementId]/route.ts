import { db, handle, HttpError, must, optText, requireNumber, requireWallet } from "@/lib/db";
import {
  PLATFORM_FEE_PCT,
  STATUS_AFTER,
  twPost,
  USDC_TRUSTLINE,
  type EscrowAction,
} from "@/lib/trustless";

type Agreement = {
  id: string;
  buyer_wallet: string;
  supplier_wallet: string;
  arbiter_wallet: string;
  product: string;
  quantity: number;
  unit: string;
  total_amount: number;
  pnct_max_pct: number;
  terms_hash: string;
  escrow_contract_id: string | null;
  status: string;
};

const ACTIONS: EscrowAction[] = ["deploy", "fund", "deliver", "approve", "release", "dispute", "resolve"];

async function load(id: string) {
  const a = must(
    await db().from("agreements").select("*").eq("id", id).maybeSingle(),
  ) as Agreement | null;
  if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
  return a;
}

async function lastInspection(agreementId: string) {
  return must(
    await db()
      .from("inspections")
      .select("*")
      .eq("agreement_id", agreementId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ) as { within_pnct: boolean } | null;
}

/**
 * Paso 1 (BUILD): arma la transacción sin firmar para una acción del escrow.
 * Quién puede hacer qué, y con qué montos, lo decide el servidor a partir del acuerdo.
 */
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ agreementId: string }> }) => {
    const { agreementId } = await ctx.params;
    const b = await req.json();
    const action = b.action as EscrowAction;
    if (!ACTIONS.includes(action)) throw new HttpError(400, "Acción inválida.");
    const wallet = requireWallet(b.wallet);
    const a = await load(agreementId);

    const need = (role: "buyer" | "supplier" | "arbiter", status: string[]) => {
      const w = { buyer: a.buyer_wallet, supplier: a.supplier_wallet, arbiter: a.arbiter_wallet }[role];
      if (wallet !== w)
        throw new HttpError(403, `Esta acción la firma ${{ buyer: "el comprador", supplier: "el proveedor", arbiter: "el árbitro" }[role]}.`);
      if (!status.includes(a.status))
        throw new HttpError(409, `No se puede hacer en el estado actual del acuerdo (${a.status}).`);
      if (action !== "deploy" && !a.escrow_contract_id)
        throw new HttpError(409, "El escrow todavía no fue creado.");
    };
    const contractId = a.escrow_contract_id;
    let res: { unsignedTransaction?: string };

    switch (action) {
      case "deploy": {
        need("buyer", ["accepted"]);
        const platform = process.env.NEXT_PUBLIC_PLATFORM_ADDRESS;
        if (!platform) throw new HttpError(500, "Falta NEXT_PUBLIC_PLATFORM_ADDRESS.");
        res = await twPost("/deployer/single-release", {
          signer: a.buyer_wallet,
          engagementId: a.id,
          title: `Supply Network: ${a.quantity} ${a.unit} ${a.product}`.slice(0, 100),
          description:
            `Acuerdo ${a.id}. PNCT ${a.pnct_max_pct}%. Huella SHA-256 de condiciones: ${a.terms_hash}`,
          roles: {
            approver: a.buyer_wallet,
            serviceProvider: a.supplier_wallet,
            platformAddress: platform,
            releaseSigner: a.buyer_wallet,
            disputeResolver: a.arbiter_wallet,
            receiver: a.supplier_wallet,
          },
          amount: Number(a.total_amount),
          platformFee: PLATFORM_FEE_PCT,
          milestones: [
            { description: `Entrega de ${a.quantity} ${a.unit} con no conformes <= ${a.pnct_max_pct}%` },
          ],
          trustline: USDC_TRUSTLINE,
        });
        break;
      }
      case "fund":
        need("buyer", ["escrow_created"]);
        res = await twPost("/escrow/single-release/fund-escrow", {
          contractId,
          signer: wallet,
          amount: Number(a.total_amount),
        });
        break;
      case "deliver":
        need("supplier", ["funded"]);
        res = await twPost("/escrow/single-release/change-milestone-status", {
          contractId,
          milestoneIndex: "0",
          newStatus: "Entregado",
          newEvidence: optText(b.evidence, 300) || "Entrega registrada por el proveedor",
          serviceProvider: wallet,
        });
        break;
      case "approve": {
        need("buyer", ["delivered"]);
        const insp = await lastInspection(a.id);
        if (!insp) throw new HttpError(409, "Primero registrá la inspección de calidad.");
        if (!insp.within_pnct)
          throw new HttpError(409, "La inspección supera el PNCT: corresponde abrir una disputa, no aprobar.");
        res = await twPost("/escrow/single-release/approve-milestone", {
          contractId,
          milestoneIndex: "0",
          approver: wallet,
        });
        break;
      }
      case "release":
        need("buyer", ["approved"]);
        res = await twPost("/escrow/single-release/release-funds", {
          contractId,
          releaseSigner: wallet,
        });
        break;
      case "dispute":
        if (wallet !== a.buyer_wallet && wallet !== a.supplier_wallet)
          throw new HttpError(403, "Solo comprador o proveedor pueden abrir una disputa.");
        if (!["funded", "delivered"].includes(a.status))
          throw new HttpError(409, "Solo se puede disputar con fondos depositados y antes de aprobar.");
        res = await twPost("/escrow/single-release/dispute-escrow", { contractId, signer: wallet });
        break;
      case "resolve": {
        need("arbiter", ["disputed"]);
        const toSupplier = requireNumber(b.to_supplier, "Monto para el proveedor", { min: 0 });
        const total = Number(a.total_amount);
        if (toSupplier > total) throw new HttpError(400, "El monto supera el total del escrow.");
        const toBuyer = Math.round((total - toSupplier) * 1e7) / 1e7;
        const distributions = [
          { address: a.supplier_wallet, amount: toSupplier },
          { address: a.buyer_wallet, amount: toBuyer },
        ].filter((d) => d.amount > 0);
        res = await twPost("/escrow/single-release/resolve-dispute", {
          contractId,
          disputeResolver: wallet,
          distributions,
        });
        break;
      }
    }
    if (!res.unsignedTransaction)
      throw new HttpError(502, "Trustless Work no devolvió la transacción para firmar.");
    return { unsignedTransaction: res.unsignedTransaction, nextStatus: STATUS_AFTER[action] };
  },
);
