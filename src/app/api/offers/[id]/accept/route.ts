import { db, handle, HttpError, must, requireWallet } from "@/lib/db";
import { sha256Hex } from "@/lib/terms";

type Offer = {
  id: string;
  request_id: string;
  supplier_wallet: string;
  unit_price: number;
  total_price: number;
  lead_time_days: number;
  terms: string;
  status: string;
  created_at: string;
};
type Req = {
  id: string;
  buyer_wallet: string;
  product: string;
  quantity: number;
  unit: string;
  quality_spec: string;
  pnct_max_pct: number;
  delivery_terms: string;
  delivery_deadline: string | null;
  status: string;
};

// El comprador acepta una oferta: se formaliza el Acuerdo.
// La oferta del proveedor ya es su aceptación de esas condiciones.
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const b = await req.json();
    const buyer = requireWallet(b.wallet);
    const arbiter = requireWallet(b.arbiter_wallet);

    const offer = must(
      await db().from("offers").select("*").eq("id", id).maybeSingle(),
    ) as Offer | null;
    if (!offer) throw new HttpError(404, "Oferta no encontrada.");

    const request = must(
      await db().from("requests").select("*").eq("id", offer.request_id).maybeSingle(),
    ) as Req | null;
    if (!request) throw new HttpError(404, "Solicitud no encontrada.");
    if (request.buyer_wallet !== buyer)
      throw new HttpError(403, "Solo el comprador que publicó la solicitud puede aceptar ofertas.");
    if (request.status !== "open")
      throw new HttpError(409, "Esta solicitud ya tiene un acuerdo.");

    const arb = must(
      await db().from("companies").select("role").eq("wallet", arbiter).maybeSingle(),
    ) as { role: string } | null;
    if (arb?.role !== "arbiter") throw new HttpError(400, "El árbitro elegido no es válido.");
    if (arbiter === buyer || arbiter === offer.supplier_wallet)
      throw new HttpError(400, "El árbitro debe ser una empresa distinta del comprador y del proveedor.");

    // Condiciones pactadas: esto es lo que se "firma" con la huella digital.
    const terms = {
      version: 1,
      request_id: request.id,
      offer_id: offer.id,
      buyer: buyer,
      supplier: offer.supplier_wallet,
      arbiter,
      product: request.product,
      quantity: Number(request.quantity),
      unit: request.unit,
      unit_price: Number(offer.unit_price),
      total_amount: Number(offer.total_price),
      currency: "USDC",
      pnct_max_pct: Number(request.pnct_max_pct),
      quality_spec: request.quality_spec,
      delivery_terms: request.delivery_terms,
      delivery_deadline: request.delivery_deadline,
      lead_time_days: offer.lead_time_days,
      supplier_terms: offer.terms,
      acceptance_rule:
        "Se aprueba y libera el pago si el % de unidades no conformes en la inspección es menor o igual al PNCT. Si lo supera, se abre disputa y el árbitro decide el reparto.",
    };
    const terms_hash = sha256Hex(terms);

    // Reserva atómica: solo un pedido puede pasar la solicitud de "abierta" a "adjudicada".
    const claimed = must(
      await db().from("requests").update({ status: "awarded" }).eq("id", request.id).eq("status", "open").select("id"),
    ) as unknown[];
    if (!claimed.length) throw new HttpError(409, "Esta solicitud ya tiene un acuerdo.");

    const agreement = must(
      await db()
        .from("agreements")
        .insert({
          request_id: request.id,
          offer_id: offer.id,
          buyer_wallet: buyer,
          supplier_wallet: offer.supplier_wallet,
          arbiter_wallet: arbiter,
          product: request.product,
          quantity: request.quantity,
          unit: request.unit,
          unit_price: offer.unit_price,
          total_amount: offer.total_price,
          pnct_max_pct: request.pnct_max_pct,
          quality_spec: request.quality_spec,
          delivery_terms: request.delivery_terms,
          delivery_deadline: request.delivery_deadline,
          terms_json: terms,
          terms_hash,
          supplier_accepted_at: offer.created_at,
        })
        .select()
        .single(),
    ) as { id: string };

    must(await db().from("offers").update({ status: "accepted" }).eq("id", offer.id));
    must(
      await db()
        .from("offers")
        .update({ status: "rejected" })
        .eq("request_id", request.id)
        .neq("id", offer.id),
    );
    return agreement;
  },
);
