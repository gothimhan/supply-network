"use client";

import Link from "next/link";
import { ROLE_LABEL, useWallet } from "./WalletProvider";
import { shortAddress } from "@/lib/stellar";

export function Header() {
  const { address, profile, connect, disconnect, connecting } = useWallet();
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <nav className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Supply <span className="text-emerald-600">Network</span>
          </Link>
          {address && profile && (
            <div className="hidden gap-4 text-sm font-medium text-slate-600 md:flex">
              {profile.role !== "arbiter" && (
                <Link href="/solicitudes" className="hover:text-emerald-700">
                  {profile.role === "buyer" ? "Mis solicitudes" : "Solicitudes abiertas"}
                </Link>
              )}
              <Link href="/acuerdos" className="hover:text-emerald-700">
                Acuerdos
              </Link>
            </div>
          )}
        </nav>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Testnet
          </span>
          {address ? (
            <>
              <span className="hidden text-slate-600 sm:inline">
                {profile ? `${profile.company} · ${ROLE_LABEL[profile.role]}` : ""}{" "}
                <span className="font-mono">{shortAddress(address)}</span>
              </span>
              <button
                onClick={disconnect}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
              >
                Salir
              </button>
            </>
          ) : (
            <button
              onClick={connect}
              disabled={connecting}
              className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {connecting ? "Conectando…" : "Conectar wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
