// Llamadas del navegador a la API propia de la app.
export async function api<T = unknown>(
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? (init?.body ? "POST" : "GET"),
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Error ${res.status}`);
  return data as T;
}

export const usdc = (n: number | string) =>
  `${Number(n).toLocaleString("es-CR", { maximumFractionDigits: 2 })} USD`;

export const num = (n: number | string) =>
  Number(n).toLocaleString("es-CR", { maximumFractionDigits: 2 });

export const fecha = (d: string | null | undefined) =>
  d ? new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("es-CR") : "—";

export type RequestRow = {
  id: string;
  buyer_wallet: string;
  buyer_name: string;
  product: string;
  quantity: number;
  unit: string;
  quality_spec: string;
  pnct_max_pct: number;
  delivery_terms: string;
  delivery_deadline: string | null;
  max_unit_price: number | null;
  status: "open" | "awarded" | "closed";
  created_at: string;
  offers?: { count: number }[];
};

export type OfferRow = {
  id: string;
  request_id: string;
  supplier_wallet: string;
  supplier_name: string;
  unit_price: number;
  total_price: number;
  lead_time_days: number;
  terms: string;
  status: "submitted" | "accepted" | "rejected";
  created_at: string;
};

export type AgreementRow = {
  id: string;
  request_id: string;
  buyer_wallet: string;
  supplier_wallet: string;
  arbiter_wallet: string | null;
  buyer_name: string;
  supplier_name: string;
  arbiter_name?: string;
  product: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_amount: number;
  pnct_max_pct: number;
  quality_spec: string;
  delivery_terms: string;
  delivery_deadline: string | null;
  terms_json: Record<string, unknown>;
  terms_hash: string;
  terms_hash_valid?: boolean;
  supplier_accepted_at: string;
  buyer_accepted_at: string;
  escrow_contract_id: string | null;
  status: string;
  created_at: string;
};

export const STATUS_LABEL: Record<string, string> = {
  open: "Abierta",
  awarded: "Adjudicada",
  closed: "Cerrada",
  submitted: "Enviada",
  accepted: "Aceptada",
  rejected: "No elegida",
  escrow_created: "Garantía lista",
  funded: "Pago en garantía",
  delivered: "Entregado",
  approved: "Aprobado",
  released: "Pago liberado",
  disputed: "Con árbitro",
  resolved: "Resuelto por árbitro",
};
