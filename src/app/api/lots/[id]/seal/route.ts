import { BASE_FEE, Memo, Operation, TransactionBuilder, Asset } from "@stellar/stellar-sdk";
import { db, handle, HttpError, must, requireWallet } from "@/lib/db";
import { buildPassport, loadLot, passportHash } from "@/lib/passport";
import { horizon, NETWORK_PASSPHRASE } from "@/lib/stellar";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Lot seal on Stellar.
 * A minimal transaction (0.0000001 XLM payment to self) signed by the buyer,
 * with the passport's SHA-256 hash in the memo. It is recorded on-chain
 * with date and signer: anyone can check the passport was not altered.
 */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const b = await req.json();
  const wallet = requireWallet(b.wallet);
  const { lot, movements } = await loadLot({ id });
  if (lot.buyer_wallet !== wallet) throw new HttpError(403, "Este lote pertenece a otra empresa.");
  const hash = passportHash(await buildPassport(lot, movements));

  // Step 1: build the unsigned transaction.
  if (!b.signedXdr) {
    const account = await horizon.loadAccount(wallet);
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
      .addOperation(Operation.payment({ destination: wallet, asset: Asset.native(), amount: "0.0000001" }))
      .addMemo(Memo.hash(hash))
      .setTimeout(180)
      .build();
    return { unsignedTransaction: tx.toXDR(), hash };
  }

  // Step 2: verify the signed transaction seals THIS passport, then send it to Stellar.
  const tx = TransactionBuilder.fromXDR(String(b.signedXdr), NETWORK_PASSPHRASE);
  if ("innerTransaction" in tx) throw new HttpError(400, "Transacción no válida para sellar.");
  const memoHex = tx.memo.type === "hash" && tx.memo.value ? Buffer.from(tx.memo.value as Buffer).toString("hex") : "";
  if (tx.source !== wallet || memoHex !== hash)
    throw new HttpError(409, "El lote cambió mientras firmabas. Volvé a sellar.");
  const res = await horizon.submitTransaction(tx);
  must(await db().from("lots").update({ seal_hash: hash, seal_tx: res.hash }).eq("id", id));
  must(
    await db().from("onchain_txs").insert({ lot_id: id, kind: "seal", tx_hash: res.hash, signer: wallet }),
  );
  return { txHash: res.hash, hash };
});
