import { companyNames, db, handle, HttpError, must } from "@/lib/db";

type Offer = { supplier_wallet: string; [k: string]: unknown };

// Detalle de una solicitud. El comprador ve todas las ofertas;
// un proveedor solo ve la suya (las ofertas de otros son confidenciales).
export const GET = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const viewer = new URL(req.url).searchParams.get("wallet") ?? "";
    const request = must(
      await db().from("requests").select("*").eq("id", id).maybeSingle(),
    ) as { buyer_wallet: string } | null;
    if (!request) throw new HttpError(404, "Solicitud no encontrada.");

    let offers = must(
      await db().from("offers").select("*").eq("request_id", id).order("unit_price"),
    ) as Offer[];
    if (viewer !== request.buyer_wallet)
      offers = offers.filter((o) => o.supplier_wallet === viewer);

    const agreement = must(
      await db().from("agreements").select("id").eq("request_id", id).maybeSingle(),
    );
    const names = await companyNames([
      request.buyer_wallet,
      ...offers.map((o) => o.supplier_wallet),
    ]);
    return {
      request: { ...request, buyer_name: names[request.buyer_wallet] ?? "" },
      offers: offers.map((o) => ({ ...o, supplier_name: names[o.supplier_wallet] ?? "" })),
      agreement,
    };
  },
);
