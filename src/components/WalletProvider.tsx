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

type WalletState = {
  address: string | null;
  onTestnet: boolean;
  hasFreighter: boolean | null;
  profile: Profile | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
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

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [onTestnet, setOnTestnet] = useState(true);
  const [hasFreighter, setHasFreighter] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = (a: string) => {
    const raw = localStorage.getItem(PROFILE_KEY(a));
    const p = raw ? (JSON.parse(raw) as Profile) : null;
    setProfile(p);
    if (p) syncCompany(a, p); // asegura que la empresa exista en la base de datos
  };

  const refreshNetwork = useCallback(async () => {
    const n = await getNetwork();
    setOnTestnet(!n.error && n.networkPassphrase === NETWORK_PASSPHRASE);
  }, []);

  // Al cargar: si Freighter ya autorizó esta página, reconectar solo.
  useEffect(() => {
    (async () => {
      const c = await isConnected();
      setHasFreighter(!!c.isConnected);
      if (!c.isConnected) return;
      const allowed = await isAllowed();
      if (allowed.isAllowed && localStorage.getItem("sn.connected") === "1") {
        const a = await getAddress();
        if (a.address) {
          setAddress(a.address);
          loadProfile(a.address);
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
        throw new Error(
          "No encontramos Freighter. Instalá la extensión desde freighter.app y recargá la página.",
        );
      }
      const res = await requestAccess();
      if (res.error || !res.address)
        throw new Error(res.error?.message ?? "Conexión rechazada en Freighter.");
      localStorage.setItem("sn.connected", "1");
      setAddress(res.address);
      loadProfile(res.address);
      await refreshNetwork();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConnecting(false);
    }
  };

  const disconnect = () => {
    localStorage.removeItem("sn.connected");
    setAddress(null);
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
    if (!address) throw new Error("Conectá tu wallet primero.");
    await refreshNetwork();
    const res = await signTransaction(xdr, {
      networkPassphrase: NETWORK_PASSPHRASE,
      address,
    });
    if (res.error || !res.signedTxXdr)
      throw new Error(res.error?.message ?? "Firma rechazada en Freighter.");
    return res.signedTxXdr;
  };

  return (
    <Ctx.Provider
      value={{
        address,
        onTestnet,
        hasFreighter,
        profile,
        connecting,
        error,
        connect,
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
