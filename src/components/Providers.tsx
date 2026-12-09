"use client";

import type { ReactNode } from "react";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { WalletProvider } from "./WalletProvider";

// Billetera embebida de Cavos (https://docs.cavos.xyz): el usuario entra con email o Google
// y obtiene una cuenta de Stellar sin instalar nada. Las claves viven en el "vault" de Cavos,
// nunca en esta página. El App ID es público por diseño.
const APP_ID = process.env.NEXT_PUBLIC_CAVOS_APP_ID;
const APP_SALT = process.env.NEXT_PUBLIC_CAVOS_APP_SALT || "supply-network";

function CavosBridge({ children }: { children: ReactNode }) {
  const c = useCavos();
  const w = c.wallet?.chain === "stellar" ? c.wallet : null;
  return (
    <WalletProvider
      embedded={{
        ready: c.isAuthenticated && !!w?.address,
        loading: c.isLoading,
        address: w?.address ?? null,
        email: c.user?.email ?? null,
        error: c.authError,
        open: c.openModal,
        logout: c.logout,
        sign: async (xdr) => {
          if (!w) throw new Error("Tu billetera todavía se está preparando.");
          return w.signXdr(xdr);
        },
      }}
    >
      {children}
    </WalletProvider>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  if (!APP_ID) return <WalletProvider>{children}</WalletProvider>;
  return (
    <CavosProvider
      config={{
        appId: APP_ID,
        chains: ["stellar"],
        defaultChain: "stellar",
        network: "testnet",
        appSalt: APP_SALT,
        socialRecovery: true,
        deviceApproval: "enclave",
      }}
      modal={{ appName: "Supply Network", providers: ["google", "email"] }}
    >
      <CavosBridge>{children}</CavosBridge>
    </CavosProvider>
  );
}
