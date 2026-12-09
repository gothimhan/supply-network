"use client";

import type { ReactNode } from "react";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { WalletProvider } from "./WalletProvider";

// Cavos embedded wallet (https://docs.cavos.xyz): the user signs in with email or Google
// and gets a Stellar account without installing anything. Keys live in Cavos' vault,
// never in this page. The App ID is public by design.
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
        // OAuth returns to the site root, which is registered in the Cavos dashboard (Callback URLs).
        redirectUri: typeof window !== "undefined" ? window.location.origin : undefined,
        socialRecovery: true,
        deviceApproval: "enclave",
      }}
      modal={{ appName: "Supply Network", providers: ["google", "email"] }}
    >
      <CavosBridge>{children}</CavosBridge>
    </CavosProvider>
  );
}
