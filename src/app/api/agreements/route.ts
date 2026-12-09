import { companyNames, db, handle, must, requireWallet } from "@/lib/db";

type Row = { buyer_wallet: string; supplier_wallet: string; [k: string]: unknown };

// Agreements where this wallet takes part (as buyer, supplier or arbiter).
export const GET = handle(async (req: Request) => {
  const wallet = requireWallet(new URL(req.url).searchParams.get("wallet"));
  const rows = must(
    await db()
      .from("agreements")
      .select("*")
      .or(
        `buyer_wallet.eq.${wallet},supplier_wallet.eq.${wallet},arbiter_wallet.eq.${wallet}`,
      )
      .order("created_at", { ascending: false }),
  ) as Row[];
  const names = await companyNames(rows.flatMap((r) => [r.buyer_wallet, r.supplier_wallet]));
  return rows.map((r) => ({
    ...r,
    buyer_name: names[r.buyer_wallet] ?? "",
    supplier_name: names[r.supplier_wallet] ?? "",
  }));
});
