// Reglas de quién puede hacer qué en el pago en garantía, y en qué estado.
// Se usan al ARMAR la transacción y otra vez al RECIBIRLA firmada.
import { Address, Operation, TransactionBuilder } from "@stellar/stellar-sdk";
import { HttpError } from "./db";
import { NETWORK_PASSPHRASE } from "./stellar";
import { twGet, type EscrowAction } from "./trustless";

export type AgreementForEscrow = {
  id: string;
  buyer_wallet: string;
  supplier_wallet: string;
  arbiter_wallet: string;
  total_amount: number;
  escrow_contract_id: string | null;
  status: string;
};

const RULES: Record<EscrowAction, { who: ("buyer" | "supplier" | "arbiter")[]; from: string[] }> = {
  deploy: { who: ["buyer"], from: ["accepted"] },
  fund: { who: ["buyer"], from: ["escrow_created"] },
  deliver: { who: ["supplier"], from: ["funded"] },
  approve: { who: ["buyer"], from: ["delivered"] },
  release: { who: ["buyer"], from: ["approved"] },
  dispute: { who: ["buyer", "supplier"], from: ["funded", "delivered"] },
  resolve: { who: ["arbiter"], from: ["disputed"] },
};
const WHO_LABEL = { buyer: "el comprador", supplier: "el proveedor", arbiter: "el árbitro" };

/** Lanza un error claro si esta wallet no puede hacer esta acción ahora. */
export function checkTurn(a: AgreementForEscrow, action: EscrowAction, wallet: string) {
  const rule = RULES[action];
  const roleOf = { buyer: a.buyer_wallet, supplier: a.supplier_wallet, arbiter: a.arbiter_wallet };
  if (!rule.who.some((r) => roleOf[r] === wallet))
    throw new HttpError(403, `Este paso lo confirma ${rule.who.map((r) => WHO_LABEL[r]).join(" o ")}.`);
  if (!rule.from.includes(a.status))
    throw new HttpError(409, "Este paso no corresponde en este momento. Actualizá la página.");
  if (action !== "deploy" && !a.escrow_contract_id)
    throw new HttpError(409, "El pago en garantía todavía no fue creado.");
}

/**
 * Verifica que la transacción firmada sea una llamada al contrato de ESTE acuerdo,
 * hecha por la wallet que corresponde (no un pago cualquiera reenviado).
 */
export function checkSignedTx(signedXdr: string, wallet: string, action: EscrowAction, contractId: string | null) {
  let tx: ReturnType<typeof TransactionBuilder.fromXDR>;
  try {
    tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  } catch {
    throw new HttpError(400, "La confirmación recibida no es válida.");
  }
  // Billeteras embebidas pueden patrocinar la comisión de red (fee bump): se valida la transacción interna.
  if ("innerTransaction" in tx) tx = tx.innerTransaction;
  if (tx.source !== wallet) throw new HttpError(403, "La confirmación no corresponde a tu billetera.");
  if (tx.operations.length !== 1 || tx.operations[0].type !== "invokeHostFunction")
    throw new HttpError(400, "La confirmación no corresponde a este pago.");
  if (action === "deploy") return;
  const fn = (tx.operations[0] as Operation.InvokeHostFunction).func;
  if (fn.type !== "hostFunctionTypeInvokeContract")
    throw new HttpError(400, "La confirmación no corresponde a este pago.");
  const target = Address.fromScAddress(fn.invokeContract.contractAddress).toString();
  if (target !== contractId) throw new HttpError(400, "La confirmación es de otro contrato.");
}

type EscrowOnChain = {
  amount: number;
  roles: Record<string, string>;
  trustline?: { address?: string };
  balance?: number;
};

export async function readEscrow(contractId: string): Promise<EscrowOnChain> {
  const list = await twGet<EscrowOnChain[]>(
    `/helper/get-escrow-by-contract-ids?contractIds[]=${encodeURIComponent(contractId)}&validateOnChain=true`,
  );
  if (!Array.isArray(list) || !list[0]) throw new HttpError(502, "No pudimos leer el pago en garantía.");
  return list[0];
}

/** Después de crear: el contrato tiene que tener exactamente los roles y el monto del acuerdo. */
export async function checkDeployedEscrow(contractId: string, a: AgreementForEscrow) {
  const e = await readEscrow(contractId);
  const r = e.roles ?? {};
  const ok =
    r.approver === a.buyer_wallet &&
    r.releaseSigner === a.buyer_wallet &&
    r.serviceProvider === a.supplier_wallet &&
    r.receiver === a.supplier_wallet &&
    r.disputeResolver === a.arbiter_wallet &&
    Number(e.amount) === Number(a.total_amount);
  if (!ok) throw new HttpError(409, "El contrato creado no coincide con las condiciones del acuerdo.");
}

