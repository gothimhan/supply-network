import { db, handle, HttpError, must, optText, requireNumber, requireWallet } from "@/lib/db";

// El comprador registra la inspección de calidad de la mercadería recibida.
// El servidor calcula el % no conforme y lo compara con el PNCT pactado.
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const b = await req.json();
    const wallet = requireWallet(b.wallet);
    const a = must(
      await db().from("agreements").select("buyer_wallet,status,pnct_max_pct").eq("id", id).maybeSingle(),
    ) as { buyer_wallet: string; status: string; pnct_max_pct: number } | null;
    if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
    if (a.buyer_wallet !== wallet) throw new HttpError(403, "Solo el comprador registra la inspección.");
    if (a.status !== "delivered")
      throw new HttpError(409, "La inspección se registra después de que el proveedor marca la entrega.");

    const received = requireNumber(b.received_qty, "Unidades recibidas", { gt: 0 });
    const nonconforming = requireNumber(b.nonconforming_qty, "Unidades no conformes", { min: 0 });
    if (nonconforming > received)
      throw new HttpError(400, "Las no conformes no pueden superar las recibidas.");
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
