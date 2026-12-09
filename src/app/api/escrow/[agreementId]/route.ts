import { db, handle, HttpError, must, optText, requireNumber, requireWallet } from "@/lib/db";
import { checkTurn } from "@/lib/escrowRules";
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
 * Step 1 (BUILD): builds the unsigned transaction for an escrow action.
 * Who may do what, and with which amounts, is decided by the server from the agreement.
 */
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ agreementId: string }> }) => {
    const { agreementId } = await ctx.params;
    const b = await req.json();
    const action = b.action as EscrowAction;
    if (!ACTIONS.includes(action)) throw new HttpError(400, "Acción inválida.");
    const wallet = requireWallet(b.wallet);
    const a = await load(agreementId);

    // Role and state: the same rules are checked again when the signed transaction comes back.
    checkTurn(a, action, wallet);
    const contractId = a.escrow_contract_id;
    let res: { unsignedTransaction?: string };

    switch (action) {
      case "deploy": {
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
        res = await twPost("/escrow/single-release/fund-escrow", {
          contractId,
          signer: wallet,
          amount: Number(a.total_amount),
        });
        break;
      case "deliver":
        res = await twPost("/escrow/single-release/change-milestone-status", {
          contractId,
          milestoneIndex: "0",
          newStatus: "Entregado",
          newEvidence: optText(b.evidence, 300) || "Entrega registrada por el proveedor",
          serviceProvider: wallet,
        });
        break;
      case "approve": {
        const insp = await lastInspection(a.id);
        if (!insp) throw new HttpError(409, "Primero registrá el control de calidad.");
        if (!insp.within_pnct)
          throw new HttpError(409, "El control supera la tolerancia de defectos: corresponde enviarlo al árbitro, no aprobar.");
        res = await twPost("/escrow/single-release/approve-milestone", {
          contractId,
          milestoneIndex: "0",
          approver: wallet,
        });
        break;
      }
      case "release":
        res = await twPost("/escrow/single-release/release-funds", {
          contractId,
          releaseSigner: wallet,
        });
        break;
      case "dispute":
        res = await twPost("/escrow/single-release/dispute-escrow", { contractId, signer: wallet });
        break;
      case "resolve": {
        const toSupplier = Math.round(requireNumber(b.to_supplier, "Monto para el proveedor", { min: 0 }) * 1e7) / 1e7;
        const total = Number(a.total_amount);
        if (toSupplier > total) throw new HttpError(400, "El monto supera el total del pago.");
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
      throw new HttpError(502, "El servicio de pagos no respondió. Probá de nuevo en unos segundos.");
    return { unsignedTransaction: res.unsignedTransaction, nextStatus: STATUS_AFTER[action] };
  },
);
