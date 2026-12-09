import { db, handle, must } from "@/lib/db";
import { buildPassport, loadLot, passportHash } from "@/lib/passport";

// Pasaporte PÚBLICO del lote (lo que abre el QR). Sin precios ni datos comerciales.
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ code: string }> }) => {
  const { code } = await ctx.params;
  const { lot, movements } = await loadLot({ code: code.toUpperCase() });
  const passport = await buildPassport(lot, movements);
  const hash = passportHash(passport);
  const seals = must(
    await db().from("onchain_txs").select("tx_hash,created_at").eq("lot_id", lot.id).eq("kind", "seal").order("created_at"),
  );
  return {
    passport,
    hash,
    seal: lot.seal_hash ? { hash: lot.seal_hash, tx: lot.seal_tx, matches_current: lot.seal_hash === hash } : null,
    seals,
  };
});
