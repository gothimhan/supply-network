import {
  Asset,
  BASE_FEE,
  Horizon,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

export const HORIZON_URL =
  process.env.NEXT_PUBLIC_HORIZON_URL ?? "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;

// USDC de Circle en Stellar Testnet (verificado en Horizon: home_domain centre.io).
export const USDC_ISSUER =
  process.env.NEXT_PUBLIC_USDC_ISSUER ||
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const USDC = new Asset("USDC", USDC_ISSUER);

export const horizon = new Horizon.Server(HORIZON_URL);

export const expertTx = (hash: string) =>
  `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const expertAccount = (address: string) =>
  `https://stellar.expert/explorer/testnet/account/${address}`;

export type Balances = {
  exists: boolean;
  xlm: string;
  usdc: string | null; // null = sin trustline USDC
};

export async function getBalances(address: string): Promise<Balances> {
  try {
    const account = await horizon.loadAccount(address);
    let xlm = "0";
    let usdc: string | null = null;
    for (const b of account.balances) {
      if (b.asset_type === "native") xlm = b.balance;
      else if (
        "asset_code" in b &&
        b.asset_code === "USDC" &&
        b.asset_issuer === USDC_ISSUER
      )
        usdc = b.balance;
    }
    return { exists: true, xlm, usdc };
  } catch (e: unknown) {
    const status = (e as { response?: { status?: number } })?.response?.status;
    if (status === 404) return { exists: false, xlm: "0", usdc: null };
    throw e;
  }
}

/** Fondea una cuenta de Testnet con XLM de prueba (Friendbot). */
export async function fundWithFriendbot(address: string) {
  const res = await fetch(
    `https://friendbot.stellar.org?addr=${encodeURIComponent(address)}`,
  );
  if (!res.ok) throw new Error("Friendbot no pudo fondear la cuenta.");
  const data = (await res.json()) as { hash?: string };
  return data.hash;
}

/** Construye (sin firmar) la transacción que habilita USDC en la cuenta. */
export async function buildUsdcTrustlineTx(address: string): Promise<string> {
  const account = await horizon.loadAccount(address);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(Operation.changeTrust({ asset: USDC }))
    .setTimeout(180)
    .build();
  return tx.toXDR();
}

/** Envía a la red una transacción ya firmada por la wallet. */
export async function submitSignedXdr(signedXdr: string): Promise<string> {
  const tx = TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);
  const res = await horizon.submitTransaction(tx);
  return res.hash;
}

export const shortAddress = (a: string) => `${a.slice(0, 5)}…${a.slice(-5)}`;
