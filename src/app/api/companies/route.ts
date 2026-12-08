import { db, handle, HttpError, must, requireText, requireWallet } from "@/lib/db";

// Lista empresas por rol (ej. ?role=arbiter para elegir árbitro).
export const GET = handle(async (req: Request) => {
  const role = new URL(req.url).searchParams.get("role");
  let q = db().from("companies").select("wallet,name,role").order("created_at");
  if (role) q = q.eq("role", role);
  return must(await q);
});

// Alta o actualización del perfil de empresa asociado a una wallet.
export const POST = handle(async (req: Request) => {
  const body = await req.json();
  const wallet = requireWallet(body.wallet);
  const name = requireText(body.name, "nombre de la empresa", 120);
  const role = body.role;
  if (!["buyer", "supplier", "arbiter"].includes(role))
    throw new HttpError(400, "Rol inválido.");
  return must(
    await db()
      .from("companies")
      .upsert({ wallet, name, role }, { onConflict: "wallet" })
      .select()
      .single(),
  );
});
