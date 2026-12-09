"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Boxes,
  FileSignature,
  LayoutDashboard,
  LogOut,
  Scale,
  Search,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { ROLE_LABEL, useWallet, type Role } from "./WalletProvider";
import { shortAddress } from "@/lib/stellar";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: Record<Role, NavItem[]> = {
  buyer: [
    { href: "/", label: "Inicio", icon: LayoutDashboard },
    { href: "/solicitudes", label: "Mis compras", icon: ShoppingCart },
    { href: "/acuerdos", label: "Acuerdos y pagos", icon: FileSignature },
    { href: "/inventario", label: "Inventario", icon: Boxes },
  ],
  supplier: [
    { href: "/", label: "Inicio", icon: LayoutDashboard },
    { href: "/solicitudes", label: "Oportunidades", icon: Search },
    { href: "/acuerdos", label: "Acuerdos y cobros", icon: FileSignature },
  ],
  arbiter: [
    { href: "/", label: "Inicio", icon: LayoutDashboard },
    { href: "/acuerdos", label: "Casos asignados", icon: Scale },
  ],
};

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-lime-brand text-ink-950">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
          <path d="m8.5 12 2.5 2.5 4.5-5" />
        </svg>
      </span>
      <span className={`text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-ink-950"}`}>
        Supply Network
      </span>
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { address, profile, disconnect } = useWallet();

  // Página pública del lote (QR): sin menú, sin wallet.
  if (path.startsWith("/lote")) return <>{children}</>;
  // Sin sesión o sin perfil: pantalla completa (landing / onboarding).
  if (!address || !profile) return <>{children}</>;

  const items = NAV[profile.role];
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div className="flex min-h-screen">
      {/* Barra lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-ink-950 px-4 py-6 text-white md:flex">
        <Link href="/" className="px-2"><Logo light /></Link>
        <nav className="mt-10 space-y-1">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active(href) ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}>
              <Icon className={`h-[18px] w-[18px] ${active(href) ? "text-lime-brand" : ""}`} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-white/5 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">{ROLE_LABEL[profile.role]}</p>
            <p className="mt-1 truncate text-sm font-semibold">{profile.company}</p>
            <p className="mt-1 font-mono text-xs text-white/50">{shortAddress(address)}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Stellar Testnet
            </span>
          </div>
          <button onClick={disconnect}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/50 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Desconectar wallet
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior (celular) */}
        <header className="sticky top-0 z-10 bg-ink-950 text-white md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Logo light />
            <button onClick={disconnect} aria-label="Desconectar" className="text-white/60"><LogOut className="h-5 w-5" /></button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
            {items.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}
                className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                  active(href) ? "bg-lime-brand text-ink-950" : "bg-white/10 text-white/70"
                }`}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </Link>
            ))}
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}
