// Integración con la API REST de Trustless Work (versión 1, Testnet).
// Documentación: https://docs.trustlesswork.com/trustless-work/api-rest
// Solo servidor: la API key nunca llega al navegador.
import { HttpError } from "./db";
import { USDC_ISSUER } from "./stellar";

const BASE = process.env.TRUSTLESS_WORK_API_URL || "https://dev.api.trustlesswork.com";

/** Comisión de la plataforma Supply Network sobre cada operación (en %). */
export const PLATFORM_FEE_PCT = 1;

export async function twPost<T = Record<string, unknown>>(
  path: string,
  body: unknown,
): Promise<T> {
  const key = process.env.TRUSTLESS_WORK_API_KEY;
  if (!key) throw new HttpError(500, "Falta TRUSTLESS_WORK_API_KEY en .env.local.");
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const details = data.details ? ` ${JSON.stringify(data.details)}` : "";
    throw new HttpError(
      res.status >= 500 ? 502 : 400,
      `Trustless Work: ${String(data.message ?? res.statusText)}${details}`,
    );
  }
  return data as T;
}

export async function twGet<T = unknown>(path: string): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "x-api-key": process.env.TRUSTLESS_WORK_API_KEY ?? "" },
    cache: "no-store",
  });
  if (!res.ok) throw new HttpError(502, `Trustless Work: error ${res.status} al leer el escrow.`);
  return (await res.json()) as T;
}

/** Trustline de USDC (Circle, Testnet) tal como la espera la API v1. */
export const USDC_TRUSTLINE = { address: USDC_ISSUER, symbol: "USDC" };

export type EscrowAction =
  | "deploy"
  | "fund"
  | "deliver"
  | "approve"
  | "release"
  | "dispute"
  | "resolve";

/** Estado del acuerdo después de cada acción confirmada en la red. */
export const STATUS_AFTER: Record<EscrowAction, string> = {
  deploy: "escrow_created",
  fund: "funded",
  deliver: "delivered",
  approve: "approved",
  release: "released",
  dispute: "disputed",
  resolve: "resolved",
};

export const ACTION_LABEL: Record<string, string> = {
  deploy: "Escrow creado",
  fund: "Depósito de USDC en escrow",
  deliver: "Entrega registrada",
  approve: "Recepción aprobada",
  release: "Pago liberado al proveedor",
  dispute: "Disputa abierta",
  resolve: "Disputa resuelta por árbitro",
  seal: "Sello del lote",
};
