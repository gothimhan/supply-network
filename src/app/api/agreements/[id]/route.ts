import { companyNames, db, handle, HttpError, must } from "@/lib/db";
import { sha256Hex } from "@/lib/terms";

type Agreement = {
  buyer_wallet: string;
  supplier_wallet: string;
  arbiter_wallet: string | null;
  terms_json: unknown;
  terms_hash: string;
  [k: string]: unknown;
};

// Detalle del acuerdo, con inspecciones y transacciones on-chain.
// Solo lo ven las partes (comprador, proveedor, árbitro).
export const GET = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const viewer = new URL(req.url).searchParams.get("wallet") ?? "";
    const a = must(
      await db().from("agreements").select("*").eq("id", id).maybeSingle(),
    ) as Agreement | null;
    if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
    if (![a.buyer_wallet, a.supplier_wallet, a.arbiter_wallet].includes(viewer))
      throw new HttpError(403, "Solo las partes del acuerdo pueden verlo.");

    const [inspections, txs, lot] = await Promise.all([
      db().from("inspections").select("*").eq("agreement_id", id).order("created_at"),
      db().from("onchain_txs").select("*").eq("agreement_id", id).order("created_at"),
      db().from("lots").select("id,public_code").eq("agreement_id", id).maybeSingle(),
    ]);
    const names = await companyNames(
      [a.buyer_wallet, a.supplier_wallet, a.arbiter_wallet].filter(Boolean) as string[],
    );
    return {
      agreement: {
        ...a,
        buyer_name: names[a.buyer_wallet] ?? "",
        supplier_name: names[a.supplier_wallet] ?? "",
        arbiter_name: a.arbiter_wallet ? (names[a.arbiter_wallet] ?? "") : "",
        // Verificación de integridad: se recalcula la huella de las condiciones guardadas.
        terms_hash_valid: sha256Hex(a.terms_json) === a.terms_hash,
      },
      inspections: must(inspections),
      txs: must(txs),
      lot: must(lot),
    };
  },
);
