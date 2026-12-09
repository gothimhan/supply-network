// Pasaporte digital del lote: la versión PÚBLICA (sin precios ni datos comerciales).
import { companyNames, db, HttpError, must } from "./db";
import { sha256Hex } from "./terms";

export type Lot = {
  id: string;
  public_code: string;
  agreement_id: string;
  buyer_wallet: string;
  supplier_wallet: string;
  product: string;
  unit: string;
  accepted_qty: number;
  current_qty: number;
  status: "active" | "closed";
  seal_hash: string | null;
  seal_tx: string | null;
  created_at: string;
};

export type Movement = {
  id: string;
  lot_id: string;
  type: "in" | "out" | "shrinkage" | "loss" | "close";
  qty: number;
  reason: string;
  created_at: string;
};

export async function loadLot(where: { id?: string; code?: string }) {
  let q = db().from("lots").select("*");
  q = where.id ? q.eq("id", where.id) : q.eq("public_code", where.code ?? "");
  const lot = must(await q.maybeSingle()) as Lot | null;
  if (!lot) throw new HttpError(404, "Lote no encontrado.");
  const movements = must(
    await db().from("lot_movements").select("*").eq("lot_id", lot.id).order("created_at"),
  ) as Movement[];
  return { lot, movements };
}

/** Datos públicos y verificables del lote. Lo que se sella en Stellar es la huella de este objeto. */
export async function buildPassport(lot: Lot, movements: Movement[]) {
  const [agreement, inspection, txs, names] = await Promise.all([
    db().from("agreements").select("pnct_max_pct,escrow_contract_id,status").eq("id", lot.agreement_id).single(),
    db()
      .from("inspections")
      .select("received_qty,nonconforming_qty,nonconforming_pct,within_pnct,created_at")
      .eq("agreement_id", lot.agreement_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db().from("onchain_txs").select("kind,tx_hash,created_at").eq("agreement_id", lot.agreement_id).order("created_at"),
    companyNames([lot.supplier_wallet]),
  ]);
  const ag = must(agreement) as { pnct_max_pct: number; escrow_contract_id: string | null; status: string };
  const insp = must(inspection) as {
    received_qty: number; nonconforming_qty: number; nonconforming_pct: number; within_pnct: boolean; created_at: string;
  } | null;

  return {
    version: 1,
    lot_code: lot.public_code,
    product: lot.product,
    unit: lot.unit,
    supplier: names[lot.supplier_wallet] ?? "",
    supplier_wallet: lot.supplier_wallet,
    received_at: lot.created_at,
    quality: insp
      ? {
          received_qty: Number(insp.received_qty),
          nonconforming_qty: Number(insp.nonconforming_qty),
          nonconforming_pct: Number(insp.nonconforming_pct),
          pnct_max_pct: Number(ag.pnct_max_pct),
          within_pnct: insp.within_pnct,
          inspected_at: insp.created_at,
        }
      : null,
    origin: {
      escrow_contract_id: ag.escrow_contract_id,
      settlement: ag.status, // released (pago normal) o resolved (disputa resuelta)
      transactions: (must(txs) as { kind: string; tx_hash: string }[]).map((t) => ({ kind: t.kind, tx_hash: t.tx_hash })),
    },
    accepted_qty: Number(lot.accepted_qty),
    current_qty: Number(lot.current_qty),
    status: lot.status,
    movements: movements.map((m) => ({ type: m.type, qty: Number(m.qty), at: m.created_at })),
  };
}

export const passportHash = (p: unknown) => sha256Hex(p);

/** Código público corto y legible, ej. SN-7K2Q9X. */
export function newLotCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `SN-${s}`;
}
