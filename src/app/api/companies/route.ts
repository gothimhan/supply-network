import { db, handle, HttpError, must, requireText, requireWallet } from "@/lib/db";

// Lists companies by role (e.g. ?role=arbiter to pick an arbiter).
export const GET = handle(async (req: Request) => {
  const role = new URL(req.url).searchParams.get("role");
  let q = db().from("companies").select("wallet,name,role").order("created_at");
  if (role) q = q.eq("role", role);
  return must(await q);
});

// Creates or updates the company profile linked to a wallet.
export const POST = handle(async (req: Request) => {
  const body = await req.json();
  const wallet = requireWallet(body.wallet);
  const name = requireText(body.name, "nombre de la empresa", 120);
  const role = body.role;
  if (!["buyer", "supplier", "arbiter"].includes(role))
    throw new HttpError(400, "Rol inválido.");
  // A wallet cannot change role once registered (prevents impersonation).
  const prev = must(await db().from("companies").select("role").eq("wallet", wallet).maybeSingle()) as { role: string } | null;
  if (prev && prev.role !== role)
    throw new HttpError(409, "Esta billetera ya está registrada con otro rol. Usá otra billetera para este rol.");
  return must(
    await db()
      .from("companies")
      .upsert({ wallet, name, role }, { onConflict: "wallet" })
      .select()
      .single(),
  );
});
