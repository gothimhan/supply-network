// Solo servidor: usa la service_role key, que nunca llega al navegador.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new HttpError(
      500,
      "Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local).",
    );
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** Envuelve un handler y convierte errores en respuestas JSON legibles. */
export function handle<A extends unknown[]>(
  fn: (...args: A) => Promise<unknown>,
) {
  return async (...args: A) => {
    try {
      const data = await fn(...args);
      return Response.json(data ?? { ok: true });
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      const message =
        e instanceof Error ? e.message : "Error inesperado en el servidor.";
      if (status === 500) console.error(e);
      return Response.json({ error: message }, { status });
    }
  };
}

/** Lanza un error si la consulta de Supabase falló; si no, devuelve los datos. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new HttpError(500, res.error.message);
  return res.data as T;
}

const STELLAR_ADDRESS = /^G[A-Z2-7]{55}$/;

export function requireWallet(v: unknown): string {
  if (typeof v !== "string" || !STELLAR_ADDRESS.test(v))
    throw new HttpError(400, "Dirección de wallet inválida.");
  return v;
}

export function requireText(v: unknown, field: string, max = 500): string {
  if (typeof v !== "string" || !v.trim())
    throw new HttpError(400, `Falta completar: ${field}.`);
  return v.trim().slice(0, max);
}

export function optText(v: unknown, max = 1000): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function requireNumber(
  v: unknown,
  field: string,
  opts: { min?: number; max?: number; gt?: number } = {},
): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n))
    throw new HttpError(400, `${field} debe ser un número.`);
  if (opts.gt !== undefined && !(n > opts.gt))
    throw new HttpError(400, `${field} debe ser mayor que ${opts.gt}.`);
  if (opts.min !== undefined && n < opts.min)
    throw new HttpError(400, `${field} debe ser al menos ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max)
    throw new HttpError(400, `${field} no puede superar ${opts.max}.`);
  return n;
}

/** Mapa wallet -> nombre de empresa, para mostrar nombres en vez de direcciones. */
export async function companyNames(wallets: string[]) {
  const unique = [...new Set(wallets.filter(Boolean))];
  if (!unique.length) return {} as Record<string, string>;
  const rows = must(
    await db().from("companies").select("wallet,name").in("wallet", unique),
  ) as { wallet: string; name: string }[];
  return Object.fromEntries(rows.map((r) => [r.wallet, r.name])) as Record<string, string>;
}
