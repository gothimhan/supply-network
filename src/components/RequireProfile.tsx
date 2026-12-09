"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useWallet, type Role } from "./WalletProvider";

/** Muestra el contenido solo si hay wallet conectada y perfil guardado. */
export function RequireProfile({
  roles,
  children,
}: {
  roles?: Role[];
  children: ReactNode;
}) {
  const { address, profile, connect } = useWallet();
  if (!address)
    return (
      <Center>
        <p>Conectá tu wallet para continuar.</p>
        <button
          onClick={connect}
          className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Conectar wallet
        </button>
      </Center>
    );
  if (!profile)
    return (
      <Center>
        <p>Primero identificá tu empresa.</p>
        <Link href="/" className="mt-4 inline-block font-semibold text-emerald-700 underline">
          Ir al panel
        </Link>
      </Center>
    );
  if (roles && !roles.includes(profile.role))
    return (
      <Center>
        <p>Esta sección no corresponde a tu rol.</p>
      </Center>
    );
  return <>{children}</>;
}

function Center({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24 text-center text-stone-600">
      <div>{children}</div>
    </main>
  );
}
