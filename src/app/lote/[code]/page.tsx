"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgeCheck, ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/AppShell";
import { Loading } from "@/components/ui";
import { api, fecha, num } from "@/lib/api";
import { expertTx } from "@/lib/stellar";

type Passport = {
  lot_code: string;
  product: string;
  unit: string;
  supplier: string;
  received_at: string;
  quality: {
    received_qty: number; nonconforming_qty: number; nonconforming_pct: number;
    pnct_max_pct: number; within_pnct: boolean; inspected_at: string;
  } | null;
  origin: { escrow_contract_id: string | null; settlement: string; transactions: { kind: string; tx_hash: string }[] };
  accepted_qty: number;
  current_qty: number;
  status: string;
  movements: { type: string; qty: number; at: string }[];
};
type Data = { passport: Passport; hash: string; seal: { hash: string; tx: string; matches_current: boolean } | null };

const MOVE: Record<string, string> = { in: "Ingreso", out: "Salida", shrinkage: "Merma", loss: "Pérdida", close: "Cierre" };
const TX: Record<string, string> = {
  deploy: "Pago protegido creado", fund: "Dinero depositado", deliver: "Entrega registrada",
  approve: "Calidad aprobada", release: "Proveedor pagado", dispute: "Desacuerdo abierto", resolve: "Decisión del árbitro",
};

export default function PublicLot() {
  const { code } = useParams<{ code: string }>();
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<Data>(`/api/public/lots/${code}`)
      .then((r) => !cancelled && setD(r))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => { cancelled = true; };
  }, [code]);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-ink-950 px-5 pb-24 pt-5 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Logo light />
          <span className="text-xs text-white/50">Pasaporte de lote</span>
        </div>
      </header>
      <main className="mx-auto -mt-20 max-w-2xl px-5 pb-16">
        {!d ? (
          <div className="rounded-3xl bg-white p-8">{err ? <p className="text-rose-700">{err}</p> : <Loading />}</div>
        ) : <Body d={d} />}
      </main>
    </div>
  );
}

function Body({ d }: { d: Data }) {
  const p = d.passport;
  const verified = d.seal?.matches_current;
  return (
    <div className="animate-rise space-y-4">
      <section className="rounded-3xl bg-white p-6 shadow-xl shadow-ink-950/5 sm:p-8">
        <p className="font-mono text-sm font-semibold text-emerald-700">{p.lot_code}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink-950">{p.product}</h1>
        <p className="mt-1 text-stone-500">Proveedor: <span className="font-medium text-stone-800">{p.supplier}</span> · recibido el {fecha(p.received_at)}</p>

        <div className={`mt-6 flex gap-3 rounded-2xl p-4 ${verified ? "bg-emerald-50" : d.seal ? "bg-amber-50" : "bg-stone-50"}`}>
          {verified ? <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-700" /> : <ShieldAlert className="h-6 w-6 shrink-0 text-amber-600" />}
          <div className="text-sm">
            <p className={`font-semibold ${verified ? "text-emerald-800" : "text-stone-800"}`}>
              {verified ? "Historial verificado en Stellar" : d.seal ? "Hay movimientos posteriores al último sello" : "Este lote todavía no fue sellado"}
            </p>
            <p className="mt-0.5 text-stone-600">
              {verified
                ? "La huella de esta página coincide con la registrada públicamente: los datos no se modificaron."
                : "Los datos vienen del registro de la empresa; el sello público permite comprobar que no se alteraron."}
            </p>
            {d.seal?.tx && (
              <a href={expertTx(d.seal.tx)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-medium text-emerald-700 underline">
                Ver sello <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </section>

      {p.quality && (
        <section className="rounded-3xl bg-white p-6 sm:p-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">Control de calidad</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <Kpi label="Recibidas" value={num(p.quality.received_qty)} />
            <Kpi label="Con defectos" value={`${num(p.quality.nonconforming_pct)}%`} />
            <Kpi label="Tolerancia" value={`${num(p.quality.pnct_max_pct)}%`} />
          </div>
          <p className={`mt-4 flex items-center gap-2 text-sm font-medium ${p.quality.within_pnct ? "text-emerald-700" : "text-amber-700"}`}>
            <BadgeCheck className="h-5 w-5" />
            {p.quality.within_pnct ? "Cumplió la calidad pactada" : "No cumplió la calidad pactada: el reparto lo decidió un árbitro"}
          </p>
        </section>
      )}

      <section className="rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">Trayectoria</h2>
        <p className="mt-3 text-sm text-stone-600">
          {num(p.accepted_qty)} {p.unit} aceptadas · {num(p.current_qty)} {p.unit} en stock · {p.status === "active" ? "lote activo" : "lote cerrado"}
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {p.movements.map((m, i) => (
            <li key={i} className="flex justify-between border-b border-stone-100 pb-2 last:border-0">
              <span className="text-stone-700">{MOVE[m.type] ?? m.type} · {num(m.qty)} {p.unit}</span>
              <span className="text-stone-400">{fecha(m.at)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-white p-6 sm:p-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">Comprobantes de la compra</h2>
        <p className="mt-1 text-xs text-stone-500">El pago se hizo con dinero protegido: cada paso es verificable públicamente.</p>
        <ul className="mt-4 space-y-2 text-sm">
          {p.origin.transactions.map((t) => (
            <li key={t.tx_hash} className="flex items-center justify-between gap-3">
              <span className="text-stone-700">{TX[t.kind] ?? t.kind}</span>
              <a href={expertTx(t.tx_hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
                Ver <ExternalLink className="h-3 w-3" />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-center text-xs text-stone-400">Supply Network · Red de pruebas de Stellar</p>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-canvas p-3">
      <p className="text-xl font-semibold tracking-tight text-ink-950">{value}</p>
      <p className="text-xs text-stone-500">{label}</p>
    </div>
  );
}
