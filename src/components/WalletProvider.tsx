"use client";

import {
  getAddress,
  getNetwork,
  isAllowed,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { NETWORK_PASSPHRASE } from "@/lib/stellar";
import { api } from "@/lib/api";

export type Role = "buyer" | "supplier" | "arbiter";

export const ROLE_LABEL: Record<Role, string> = {
  buyer: "Empresa compradora",
  supplier: "Proveedor",
  arbiter: "Árbitro",
};

type Profile = { role: Role; company: string };

/** Billetera embebida (Cavos): la expone CavosBridge cuando hay App ID configurado. */
export type EmbeddedWallet = {
  ready: boolean;
  loading: boolean;
  address: string | null;
  email: string | null;
  error: string | null;
  open: () => void;
  logout: () => void | Promise<void>;
  sign: (xdr: string) => Promise<string>;
};

export type WalletMode = "embedded" | "freighter";

type WalletState = {
  address: string | null;
  mode: WalletMode | null;
  onTestnet: boolean;
  hasFreighter: boolean | null;
  embeddedAvailable: boolean;
  embeddedEmail: string | null;
  profile: Profile | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  connectEmbedded: () => void;
  disconnect: () => void;
  saveProfile: (p: Profile) => Promise<void>;
  sign: (xdr: string) => Promise<string>;
};

const Ctx = createContext<WalletState | null>(null);

async function syncCompany(wallet: string, p: Profile, strict = false) {
  try {
    await api("/api/companies", { body: { wallet, name: p.company, role: p.role } });
  } catch (e) {
    if (strict) throw e;
  }
}
const PROFILE_KEY = (a: string) => `sn.profile.${a}`;
const MODE_KEY = "sn.mode";

/** Mensajes de las billeteras, en lenguaje simple. */
function friendly(msg: string | undefined, fallback: string) {
  if (!msg) return fallback;
  if (/reject|declin|denied|cancel/i.test(msg)) return "Cancelaste la confirmación en tu billetera.";
  return msg;
}

export function WalletProvider({ children, embedded = null }: { children: ReactNode; embedded?: EmbeddedWallet | null }) {
  const [freighterAddress, setFreighterAddress] = useState<string | null>(null);
  const [mode, setMode] = useState<WalletMode | null>(null);
  const [onTestnet, setOnTestnet] = useState(true);
  const [hasFreighter, setHasFreighter] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const address =
    mode === "embedded" ? (embedded?.ready ? embedded.address : null) : mode === "freighter" ? freighterAddress : null;

  // Perfil de la empresa asociado a la dirección activa.
  useEffect(() => {
    if (!address) return;
    const raw = localStorage.getItem(PROFILE_KEY(address));
    const p = raw ? (JSON.parse(raw) as Profile) : null;
    queueMicrotask(() => setProfile(p));
    if (p) syncCompany(address, p);
  }, [address]);

  const refreshNetwork = useCallback(async () => {
    const n = await getNetwork();
    setOnTestnet(!n.error && n.networkPassphrase === NETWORK_PASSPHRASE);
  }, []);

  // Al cargar: recordar el modo elegido y reconectar sola si se puede.
  useEffect(() => {
    const saved = localStorage.getItem(MODE_KEY) as WalletMode | null;
    (async () => {
      const c = await isConnected();
      setHasFreighter(!!c.isConnected);
      if (saved === "embedded") {
        setMode("embedded");
        return;
      }
      if (saved !== "freighter" || !c.isConnected) return;
      const allowed = await isAllowed();
      if (allowed.isAllowed) {
        const a = await getAddress();
        if (a.address) {
          setFreighterAddress(a.address);
          setMode("freighter");
          await refreshNetwork();
        }
      }
    })();
  }, [refreshNetwork]);

  const connect = async () => {
    setError(null);
    setConnecting(true);
    try {
      const c = await isConnected();
      if (!c.isConnected) {
        setHasFreighter(false);
        throw new Error("No encontramos la extensión Freighter. Instalala desde freighter.app o entrá con tu email.");
      }
      const res = await requestAccess();
      if (res.error || !res.address) throw new Error(friendly(res.error?.message, "No se pudo conectar Freighter."));
      localStorage.setItem(MODE_KEY, "freighter");
      setFreighterAddress(res.address);
      setMode("freighter");
      await refreshNetwork();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  const connectEmbedded = () => {
    setError(null);
    if (!embedded) {
      setError("El acceso con email todavía no está configurado.");
      return;
    }
    localStorage.setItem(MODE_KEY, "embedded");
    setMode("embedded");
    if (!embedded.ready) embedded.open();
  };

  const disconnect = () => {
    if (mode === "embedded") embedded?.logout();
    localStorage.removeItem(MODE_KEY);
    setMode(null);
    setFreighterAddress(null);
    setProfile(null);
  };

  const saveProfile = async (p: Profile) => {
    if (!address) return;
    setError(null);
    try {
      await syncCompany(address, p, true);
      localStorage.setItem(PROFILE_KEY(address), JSON.stringify(p));
      setProfile(p);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const sign = async (xdr: string) => {
    if (!address) throw new Error("Entrá con tu cuenta primero.");
    if (mode === "embedded") {
      if (!embedded?.ready) throw new Error("Tu billetera todavía se está preparando.");
      try {
        return await embedded.sign(xdr);
      } catch (e) {
        throw new Error(friendly((e as Error).message, "No se pudo confirmar."));
      }
    }
    await refreshNetwork();
    const res = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address });
    if (res.error || !res.signedTxXdr) throw new Error(friendly(res.error?.message, "No se pudo confirmar en Freighter."));
    return res.signedTxXdr;
  };

  return (
    <Ctx.Provider
      value={{
        address,
        mode,
        onTestnet: mode === "embedded" ? true : onTestnet,
        hasFreighter,
        embeddedAvailable: !!embedded,
        embeddedEmail: embedded?.email ?? null,
        profile: address ? profile : null,
        connecting: connecting || (mode === "embedded" && !!embedded?.loading),
        error: error ?? (mode === "embedded" ? embedded?.error ?? null : null),
        connect,
        connectEmbedded,
        disconnect,
        saveProfile,
        sign,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useWallet() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWallet debe usarse dentro de WalletProvider");
  return v;
}
