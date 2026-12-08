import {
  db,
  handle,
  HttpError,
  must,
  optText,
  requireNumber,
  requireWallet,
} from "@/lib/db";

// El proveedor presenta (o actualiza) su oferta para una solicitud abierta.
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const b = await req.json();
    const supplier_wallet = requireWallet(b.wallet);

    const company = must(
      await db().from("companies").select("role").eq("wallet", supplier_wallet).maybeSingle(),
    ) as { role: string } | null;
    if (company?.role !== "supplier")
      throw new HttpError(403, "Solo un proveedor puede ofertar.");

    const request = must(
      await db().from("requests").select("quantity,status").eq("id", id).maybeSingle(),
    ) as { quantity: number; status: string } | null;
    if (!request) throw new HttpError(404, "Solicitud no encontrada.");
    if (request.status !== "open")
      throw new HttpError(409, "La solicitud ya no recibe ofertas.");

    const unit_price = requireNumber(b.unit_price, "Precio unitario", { gt: 0 });
    // El total se calcula en el servidor, nunca se toma del navegador.
    const total_price = Math.round(unit_price * Number(request.quantity) * 1e7) / 1e7;

    return must(
      await db()
        .from("offers")
        .upsert(
          {
            request_id: id,
            supplier_wallet,
            unit_price,
            total_price,
            lead_time_days: requireNumber(b.lead_time_days, "Plazo de entrega", { min: 0 }),
            terms: optText(b.terms),
            status: "submitted",
          },
          { onConflict: "request_id,supplier_wallet" },
        )
        .select()
        .single(),
    );
  },
);
