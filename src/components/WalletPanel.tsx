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

  const friendbot = () => run("Activar cuenta", () => fundWithFriendbot(address));
  const trustline = () =>
    run("Habilitar dólares digitales", async () => {
      const xdr = await buildUsdcTrustlineTx(address);
      const signed = await sign(xdr);
      return submitSignedXdr(signed);
    });

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-ink-950">Saldos</h2>
        <button
          onClick={refresh}
          className="text-sm font-medium text-accent hover:underline"
        >
          Actualizar
        </button>
      </div>

      {!onTestnet && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          Tu billetera Freighter está en modo real. Cambiala a modo de pruebas: abrí la extensión → ajustes →
          red → <b>Testnet</b>.
        </p>
      )}

      <CopyId address={address} href={expertAccount(address)} />

      <div className="mt-5 grid grid-cols-2 gap-4">
        <Stat label="Saldo para comisiones" value={bal ? fmt(bal.xlm) : "…"} />
        <Stat
          label="Dólares digitales (USDC)"
          value={bal ? (bal.usdc === null ? "Sin habilitar" : fmt(bal.usdc)) : "…"}
        />
      </div>

      <div className="mt-6 space-y-3">
        {bal && !bal.exists && (
          <Step
            n={1}
            text="Tu cuenta todavía no está activa. Activala gratis (modo demo)."
            action="Activar cuenta"
            onClick={friendbot}
            busy={busy !== null}
          />
        )}
        {bal && bal.exists && bal.usdc === null && (
          <Step
            n={2}
            text="Habilitá tu cuenta para recibir y pagar en dólares digitales. Tu billetera te va a pedir confirmar."
            action="Habilitar dólares"
            onClick={trustline}
            busy={busy !== null}
          />
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) === 0 && profile && profile.role !== "buyer" && (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Cuenta lista ✓. Como {profile.role === "supplier" ? "proveedor" : "árbitro"} no necesitás
            cargar saldo: los pagos te llegan directo desde la garantía.
          </p>
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) === 0 && profile?.role === "buyer" && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            Cuenta lista ✓. Para cargar dólares de prueba entrá a{" "}
            <a
              href="https://faucet.circle.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline"
            >
              faucet.circle.com
            </a>
            , elegí la red <b>Stellar Testnet</b>, pegá tu ID de cuenta (botón “Copiar” arriba) y pedí los fondos.
            Después tocá “Actualizar”.
          </p>
        )}
        {bal && bal.usdc !== null && Number(bal.usdc) > 0 && (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Cuenta lista ✓. Ya podés comprar con pago en garantía.
          </p>
        )}
      </div>

      {busy && <p className="mt-4 text-sm text-zinc-500">Procesando: {busy}…</p>}
      {err && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</p>
      )}

      {txs.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-zinc-700">
            Comprobantes
          </h3>
          <ul className="mt-2 space-y-1 text-sm">
            {txs.map((t) => (
              <li key={t.hash}>
                {t.label}:{" "}
                <a
                  href={expertTx(t.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-accent hover:underline"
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
    <div className="rounded-xl bg-zinc-50 p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900">{value}</p>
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
      <p className="text-sm text-zinc-700">{props.text}</p>
      <button
        onClick={props.onClick}
        disabled={props.busy}
        className="shrink-0 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-strong disabled:opacity-50"
      >
        {props.action}
      </button>
    </div>
  );
}

function CopyId({ address, href }: { address: string; href: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
      <span>ID de cuenta</span>
      <a href={href} target="_blank" rel="noreferrer" className="font-mono text-ink-950 hover:underline">
        {address.slice(0, 6)}…{address.slice(-6)}
      </a>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(address);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="rounded-md border border-zinc-200 px-2 py-0.5 font-medium text-zinc-600 hover:bg-zinc-50"
      >
        {copied ? "Copiado ✓" : "Copiar"}
      </button>
    </div>
  );
}
