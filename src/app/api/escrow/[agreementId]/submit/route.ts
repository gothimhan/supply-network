import { TransactionBuilder } from "@stellar/stellar-sdk";
import { db, handle, HttpError, must, requireWallet } from "@/lib/db";
import { checkDeployedEscrow, checkSignedTx, checkTurn, type AgreementForEscrow } from "@/lib/escrowRules";
import { NETWORK_PASSPHRASE } from "@/lib/stellar";
import { STATUS_AFTER, twPost, type EscrowAction } from "@/lib/trustless";

/**
 * Step 3 (SUBMIT): receives the transaction signed by the user's wallet,
 * re-validates role, state and contract, sends it to Stellar and updates the agreement.
 */
export const POST = handle(
  async (req: Request, ctx: { params: Promise<{ agreementId: string }> }) => {
    const { agreementId } = await ctx.params;
    const b = await req.json();
    const action = b.action as EscrowAction;
    if (!(action in STATUS_AFTER)) throw new HttpError(400, "Acción inválida.");
    const wallet = requireWallet(b.wallet);
    if (typeof b.signedXdr !== "string" || !b.signedXdr)
      throw new HttpError(400, "Falta la confirmación de la billetera.");

    const a = must(
      await db().from("agreements").select("*").eq("id", agreementId).maybeSingle(),
    ) as AgreementForEscrow | null;
    if (!a) throw new HttpError(404, "Acuerdo no encontrado.");
    checkTurn(a, action, wallet);
    checkSignedTx(b.signedXdr, wallet, action, a.escrow_contract_id);
    const localHash = Buffer.from(TransactionBuilder.fromXDR(b.signedXdr, NETWORK_PASSPHRASE).hash()).toString("hex");

    const sent = await twPost<Record<string, unknown>>("/helper/send-transaction", {
      signedXdr: b.signedXdr,
    });
    const txHash = String(sent.hash ?? sent.txHash ?? sent.transactionHash ?? localHash);

    const update: Record<string, unknown> = { status: STATUS_AFTER[action] };
    if (action === "deploy") {
      const escrow = sent.escrow as Record<string, unknown> | undefined;
      const contractId = sent.contractId ?? escrow?.contractId;
      if (typeof contractId !== "string") {
        console.error("send-transaction sin contractId", sent);
        throw new HttpError(502, "No recibimos la dirección del pago en garantía. Probá de nuevo.");
      }
      await checkDeployedEscrow(contractId, a);
      update.escrow_contract_id = contractId;
    }
    // Conditional state change: if another request already moved it, do not overwrite.
    const changed = must(
      await db().from("agreements").update(update).eq("id", agreementId).eq("status", a.status).select("id"),
    ) as unknown[];
    if (!changed.length) throw new HttpError(409, "El acuerdo cambió mientras confirmabas. Actualizá la página.");
    must(
      await db()
        .from("onchain_txs")
        .insert({ agreement_id: agreementId, kind: action, tx_hash: txHash, signer: wallet }),
    );
    return { txHash, status: update.status, contractId: update.escrow_contract_id };
  },
);
