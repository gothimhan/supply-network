import { TransactionBuilder } from "@stellar/stellar-sdk";
import { db, handle, HttpError, must, requireWallet } from "@/lib/db";
import { NETWORK_PASSPHRASE } from "@/lib/stellar";
import { STATUS_AFTER, twPost, type EscrowAction } from "@/lib/trustless";

/**
 * Paso 3 (SUBMIT): recibe la transacción ya firmada por la wallet del usuario,
 * la envía a Stellar a través de Trustless Work y actualiza el acuerdo.
 */
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ agreementId: string }> }) => {
    const { agreementId } = await ctx.params;
    const b = await req.json();
    const action = b.action as EscrowAction;
    if (!(action in STATUS_AFTER)) throw new HttpError(400, "Acción inválida.");
    const wallet = requireWallet(b.wallet);
    if (typeof b.signedXdr !== "string" || !b.signedXdr)
      throw new HttpError(400, "Falta la transacción firmada.");

    // La transacción tiene que venir firmada por la misma wallet que la pidió.
    let source: string;
    let localHash: string;
    try {
      const tx = TransactionBuilder.fromXDR(b.signedXdr, NETWORK_PASSPHRASE);
      source = "innerTransaction" in tx ? tx.innerTransaction.source : tx.source;
      localHash = Buffer.from(tx.hash()).toString("hex");
    } catch {
      throw new HttpError(400, "Transacción firmada inválida.");
    }
    if (source !== wallet) throw new HttpError(403, "La transacción no corresponde a tu wallet.");

    const sent = await twPost<Record<string, unknown>>("/helper/send-transaction", {
      signedXdr: b.signedXdr,
    });
    const txHash = String(
      sent.hash ?? sent.txHash ?? sent.transactionHash ?? localHash,
    );

    const update: Record<string, unknown> = { status: STATUS_AFTER[action] };
    if (action === "deploy") {
      const escrow = sent.escrow as Record<string, unknown> | undefined;
      const contractId = sent.contractId ?? escrow?.contractId;
      if (typeof contractId !== "string")
        throw new HttpError(502, `No se recibió la dirección del escrow. Respuesta: ${JSON.stringify(sent).slice(0, 300)}`);
      update.escrow_contract_id = contractId;
    }
    must(await db().from("agreements").update(update).eq("id", agreementId));
    must(
      await db()
        .from("onchain_txs")
        .insert({ agreement_id: agreementId, kind: action, tx_hash: txHash, signer: wallet }),
    );
    return { txHash, status: update.status, contractId: update.escrow_contract_id };
  },
);
