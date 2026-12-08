"use client";

import { ProfileForm } from "@/components/ProfileForm";
import { WalletPanel } from "@/components/WalletPanel";
import { useWallet } from "@/components/WalletProvider";

export default function Home() {
  const { address, connect, connecting, error, hasFreighter } = useWallet();

  if (!address) {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-24">
        <div className="max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
            Pura Vida Hackathon · Stellar · Trustless Work
          </p>
          <h1 className="mt-4 text-5xl font-bold tracking-tight text-slate-900">
            Supply Network
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600">
            Abastecimiento entre empresas con pagos en USDC protegidos por
            escrow. El pago se libera cuando la calidad recibida cumple lo
            pactado, y cada lote queda con un historial verificable por QR.
          </p>
          <button
            onClick={connect}
            disabled={connecting}
            className="mt-10 rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
          >
            {connecting ? "Conectando…" : "Conectar wallet Freighter"}
          </button>
          {hasFreighter === false && (
            <p className="mt-4 text-sm text-slate-600">
              Necesitás la extensión{" "}
              <a
                href="https://freighter.app"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 underline"
              >
                Freighter
              </a>{" "}
              en tu navegador.
            </p>
          )}
          {error && (
            <p className="mx-auto mt-4 max-w-md rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Panel</h1>
      <p className="mt-1 text-sm text-slate-500">
        Paso 1: identificá tu empresa y prepará tu wallet para operar con USDC.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <ProfileForm />
        <WalletPanel />
      </div>
    </main>
  );
}
