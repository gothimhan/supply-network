import {
  companyNames,
  db,
  handle,
  HttpError,
  must,
  optText,
  requireNumber,
  requireText,
  requireWallet,
} from "@/lib/db";

type Row = { buyer_wallet: string; [k: string]: unknown };

// Comprador: sus solicitudes (?mine=WALLET). Proveedor: solicitudes abiertas.
export const GET = handle(async (req: Request) => {
  const mine = new URL(req.url).searchParams.get("mine");
  let q = db()
    .from("requests")
    .select("*, offers(count)")
    .order("created_at", { ascending: false });
  q = mine ? q.eq("buyer_wallet", requireWallet(mine)) : q.eq("status", "open");
  const rows = must(await q) as Row[];
  const names = await companyNames(rows.map((r) => r.buyer_wallet));
  return rows.map((r) => ({ ...r, buyer_name: names[r.buyer_wallet] ?? "" }));
});

// El comprador publica una solicitud de abastecimiento.
export const POST = handle(async (req: Request) => {
  const b = await req.json();
  const buyer_wallet = requireWallet(b.wallet);
  const company = must(
    await db().from("companies").select("role").eq("wallet", buyer_wallet).maybeSingle(),
  ) as { role: string } | null;
  if (company?.role !== "buyer")
    throw new HttpError(403, "Solo una empresa compradora puede publicar solicitudes.");

  const row = {
    buyer_wallet,
    product: requireText(b.product, "producto", 120),
    quantity: requireNumber(b.quantity, "Cantidad", { gt: 0 }),
    unit: optText(b.unit, 30) || "unidades",
    quality_spec: optText(b.quality_spec),
    pnct_max_pct: requireNumber(b.pnct_max_pct, "PNCT", { min: 0, max: 100 }),
    delivery_terms: optText(b.delivery_terms),
    delivery_deadline: b.delivery_deadline || null,
    max_unit_price:
      b.max_unit_price === "" || b.max_unit_price == null
        ? null
        : requireNumber(b.max_unit_price, "Precio unitario máximo", { gt: 0 }),
  };
  return must(await db().from("requests").insert(row).select().single());
});
