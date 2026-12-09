import { db, handle, HttpError, must, optText, requireNumber, requireWallet } from "@/lib/db";
import { buildPassport, loadLot, passportHash } from "@/lib/passport";

type Ctx = { params: Promise<{ id: string }> };

// Detalle privado del lote (solo el comprador dueño del inventario).
export const GET = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const wallet = new URL(req.url).searchParams.get("wallet");
  const { lot, movements } = await loadLot({ id });
  if (lot.buyer_wallet !== wallet) throw new HttpError(403, "Este lote pertenece a otra empresa.");
  const passport = await buildPassport(lot, movements);
  const hash = passportHash(passport);
  return { lot, movements, passport_hash: hash, sealed_current: lot.seal_hash === hash };
});

// Registrar un movimiento de inventario: salida, merma, pérdida o cierre.
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const b = await req.json();
  const wallet = requireWallet(b.wallet);
  const { lot } = await loadLot({ id });
  if (lot.buyer_wallet !== wallet) throw new HttpError(403, "Este lote pertenece a otra empresa.");
  if (lot.status === "closed") throw new HttpError(409, "El lote está cerrado.");

  const type = b.type as string;
  if (!["out", "shrinkage", "loss", "close"].includes(type))
    throw new HttpError(400, "Tipo de movimiento inválido.");

  const current = Number(lot.current_qty);
  let qty = 0;
  if (type === "close") {
    qty = current; // al cerrar, lo que queda se da de baja
  } else {
    qty = requireNumber(b.qty, "Cantidad", { gt: 0 });
    if (qty > current) throw new HttpError(400, `No hay stock suficiente (disponible: ${current}).`);
  }
  const next = Math.round((current - qty) * 1e7) / 1e7;

  must(
    await db().from("lot_movements").insert({ lot_id: id, type, qty, reason: optText(b.reason, 300) }),
  );
  must(
    await db()
      .from("lots")
      .update({ current_qty: next, status: type === "close" ? "closed" : lot.status })
      .eq("id", id),
  );
  return { current_qty: next };
});
