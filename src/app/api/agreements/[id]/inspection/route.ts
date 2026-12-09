import { db, handle, HttpError, must, optText, requireNumber, requireWallet } from "@/lib/db";

// The buyer records the quality inspection of the received goods.
// The server computes the non-conforming % and compares it with the agreed PNCT (tolerance).
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const b = await req.json();
    const wallet = requireWallet(b.wallet);
    const a = must(
      await db().from("agreements").select("buyer_wallet,status,pnct_max_pct,quantity").eq("id", id).maybeSingle(),
    ) as { buyer_wallet: string; status: string; pnct_max_pct: number; quantity: number } | null;
    if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
    if (a.buyer_wallet !== wallet) throw new HttpError(403, "Solo el comprador registra el control de calidad.");
    if (a.status !== "delivered")
      throw new HttpError(409, "El control de calidad se registra después de la entrega.");

    const received = requireNumber(b.received_qty, "Unidades recibidas", { gt: 0 });
    const nonconforming = requireNumber(b.nonconforming_qty, "Unidades con defectos", { min: 0 });
    if (received > Number(a.quantity))
      throw new HttpError(400, `No podés recibir más de lo pactado (${a.quantity}).`);
    if (nonconforming > received)
      throw new HttpError(400, "Las unidades con defectos no pueden superar las recibidas.");
    const pct = Math.round((nonconforming / received) * 100 * 100) / 100;

    return must(
      await db()
        .from("inspections")
        .insert({
          agreement_id: id,
          received_qty: received,
          nonconforming_qty: nonconforming,
          nonconforming_pct: pct,
          within_pnct: pct <= Number(a.pnct_max_pct),
          notes: optText(b.notes),
        })
        .select()
        .single(),
    );
  },
);
