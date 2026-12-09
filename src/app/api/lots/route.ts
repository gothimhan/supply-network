import { companyNames, db, handle, HttpError, must, requireWallet } from "@/lib/db";
import { newLotCode, type Lot } from "@/lib/passport";

// Inventario del comprador.
export const GET = handle(async (req: Request) => {
  const wallet = requireWallet(new URL(req.url).searchParams.get("wallet"));
  const lots = must(
    await db().from("lots").select("*").eq("buyer_wallet", wallet).order("created_at", { ascending: false }),
  ) as Lot[];
  const names = await companyNames(lots.map((l) => l.supplier_wallet));
  return lots.map((l) => ({ ...l, supplier_name: names[l.supplier_wallet] ?? "" }));
});

// Incorpora al inventario el lote de un acuerdo ya liquidado (pago liberado o disputa resuelta).
export const POST = handle(async (req: Request) => {
  const b = await req.json();
  const wallet = requireWallet(b.wallet);
  const a = must(
    await db().from("agreements").select("*").eq("id", b.agreement_id).maybeSingle(),
  ) as {
    id: string; buyer_wallet: string; supplier_wallet: string; product: string; unit: string;
    quantity: number; status: string;
  } | null;
  if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
  if (a.buyer_wallet !== wallet) throw new HttpError(403, "Solo el comprador incorpora el lote.");
  if (!["released", "resolved"].includes(a.status))
    throw new HttpError(409, "El lote se incorpora cuando la operación está liquidada.");

  const existing = must(await db().from("lots").select("id").eq("agreement_id", a.id).maybeSingle());
  if (existing) return existing;

  const insp = must(
    await db()
      .from("inspections")
      .select("received_qty,nonconforming_qty")
      .eq("agreement_id", a.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ) as { received_qty: number; nonconforming_qty: number } | null;
  // Cantidad aceptada = recibidas − no conformes (según la inspección).
  const accepted = insp
    ? Number(insp.received_qty) - Number(insp.nonconforming_qty)
    : Number(a.quantity);

  const lot = must(
    await db()
      .from("lots")
      .insert({
        public_code: newLotCode(),
        agreement_id: a.id,
        buyer_wallet: a.buyer_wallet,
        supplier_wallet: a.supplier_wallet,
        product: a.product,
        unit: a.unit,
        accepted_qty: accepted,
        current_qty: accepted,
      })
      .select()
      .single(),
  ) as Lot;
  must(
    await db().from("lot_movements").insert({
      lot_id: lot.id,
      type: "in",
      qty: accepted,
      reason: "Ingreso por recepción conforme",
    }),
  );
  return lot;
});
