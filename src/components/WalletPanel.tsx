"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "./WalletProvider";
import {
  buildUsdcTrustlineTx,
  expertAccount,
  expertTx,
  fundWithFriendbot,
  getBalances,
  submitSignedXdr,
  type Balances,
} from "@/lib/stellar";

type TxLog = { label: string; hash: string };

export function WalletPanel() {
  const { address, onTestnet, sign, profile } = useWallet();
  const [bal, setBal] = useState<Balances | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [txs, setTxs] = useState<TxLog[]>([]);

  const refresh = useCallback(async () => {
    if (!address) return;
    try {
      setBal(await getBalances(address));
    } catch {
      setErr("No pudimos leer los saldos de la red. Probá de nuevo.");
    }
  }, [address]);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    getBalances(address)
      .then((b) => !cancelled && setBal(b))
      .catch(() => !cancelled && setErr("No pudimos leer los saldos de la red."));
    return () => {
      cancelled = true;
    };
  }, [address]);

  if (!address) return null;

  const run = async (label: string, fn: () => Promise<string | undefined>) => {
    setErr(null);
    setBusy(label);
    try {
      const hash = await fn();
      if (hash) setTxs((t) => [{ label, hash }, ...t]);
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const friendbot = () => run("XLM de prueba (Friendbot)", () => fundWithFriendbot(address));
  const trustline = () =>
    run("Habilitar USDC (trustline)", async () => {
      const xdr = await buildUsdcTrustlineTx(address);
      const signed = await sign(xdr);
      return submitSignedXdr(signed);
    });

  return (
    <section className="rounded-2xl border border-stone-200/80 bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink-950">Saldos</h2>
        <button
          onClick={refresh}
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          Actualizar
        </button>
      </div>

      {!onTestnet && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          Tu Freighter no está en <b>Testnet</b>. Abrí la extensión → ajustes →
          red → Testnet, y volvé a intentar.
        </p>
      )}

      <a
        href={expertAccount(address)}
        target="_blank"
        rel="noreferrer"
        className="mt-3 block break-all font-mono text-xs text-stone-500 hover:underline"
      >
        {address}
      </a>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <Stat label="XLM (para comisiones)" value={bal ? fmt(bal.xlm) : "…"} />
        <Stat
          label="USDC"
          value={bal ? (bal.usdc === null ? "No habilitado" : fmt(bal.usdc)) : "…"}
        />
      </div>

      <div className="mt-6 space-y-3">
        {bal && !bal.exists && (
          <Step
            n={1}
            text="Tu cuenta todavía no existe en Testnet. Cargale XLM de prueba gratis."
            action="Cargar XLM de prueba"
            onClick={friendbot}
            busy={busy !== null}
          />
        )}
        {bal && bal.exists && bal.usdc === null && (
          <Step
            n={2}
            text="Habilitá USDC en tu cuenta (trustline). Freighter te va a pedir que firmes."
            action="Habilitar USDC"
            onClick={trustline}
            busy={busy !== null}
          />
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) === 0 && profile && profile.role !== "buyer" && (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Listo: USDC habilitado ✓. Como {profile.role === "supplier" ? "proveedor" : "árbitro"} no
            necesitás pedir USDC: vas a recibir pagos desde el escrow.
          </p>
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) === 0 && profile?.role === "buyer" && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            USDC habilitado ✓. Para recibir USDC de prueba entrá a{" "}
            <a
              href="https://faucet.circle.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline"
            >
              faucet.circle.com
            </a>
            , elegí <b>Stellar</b> (Testnet), pegá tu dirección y pedí los fondos.
            Después tocá “Actualizar”.
          </p>
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) > 0 && (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Listo: tu cuenta tiene USDC de prueba y puede operar.
          </p>
        )}
      </div>

      {busy && <p className="mt-4 text-sm text-stone-500">Procesando: {busy}…</p>}
      {err && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {txs.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-stone-700">
            Transacciones verificables
          </h3>
          <ul className="mt-2 space-y-1 text-sm">
            {txs.map((t) => (
              <li key={t.hash}>
                {t.label}:{" "}
                <a
                  href={expertTx(t.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-emerald-700 hover:underline"
                >
                  {t.hash.slice(0, 12)}… ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const fmt = (v: string) =>
  Number(v).toLocaleString("es-CR", { maximumFractionDigits: 2 });

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stone-50 p-4">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-stone-900">{value}</p>
    </div>
  );
}

function Step(props: {
  n: number;
  text: string;
  action: string;
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
      <p className="text-sm text-stone-700">{props.text}</p>
      <button
        onClick={props.onClick}
        disabled={props.busy}
        className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {props.action}
      </button>
    </div>
  );
}
