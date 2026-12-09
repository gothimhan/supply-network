"use client";

import Link from "next/link";
import { useState } from "react";
import { Boxes, Check, ExternalLink, Scale, ShieldCheck } from "lucide-react";
import { useWallet } from "./WalletProvider";
import { Button, Card, ErrorBox, Field, inputCls, Row } from "./ui";
import { api, num, usdc, type AgreementRow } from "@/lib/api";
import { expertTx } from "@/lib/stellar";

export type Inspection = {
  id: string;
  received_qty: number;
  nonconforming_qty: number;
  nonconforming_pct: number;
  within_pnct: boolean;
  notes: string;
  created_at: string;
};
export type Tx = { id: string; kind: string; tx_hash: string; created_at: string };

const STEPS = [
  { key: "accepted", label: "Acordado" },
  { key: "escrow_created", label: "Garantía lista" },
  { key: "funded", label: "Pago depositado" },
  { key: "delivered", label: "Entregado" },
  { key: "approved", label: "Calidad aprobada" },
  { key: "released", label: "Proveedor cobró" },
];

const TX_LABEL: Record<string, string> = {
  deploy: "Garantía creada",
  fund: "Dinero depositado",
  deliver: "Entrega registrada",
  approve: "Calidad aprobada",
  release: "Pago al proveedor",
  dispute: "Desacuerdo abierto",
  resolve: "Decisión del árbitro",
  seal: "Sello del lote",
};

export function EscrowPanel({
  a,
  inspections,
  txs,
  lot,
  reload,
}: {
  a: AgreementRow;
  inspections: Inspection[];
  txs: Tx[];
  lot: { id: string; public_code: string } | null;
  reload: () => Promise<void> | void;
}) {
  const { address, sign } = useWallet();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);

  const role =
    address === a.buyer_wallet
      ? "buyer"
      : address === a.supplier_wallet
        ? "supplier"
        : address === a.arbiter_wallet
          ? "arbiter"
          : null;
  const insp = inspections[inspections.length - 1];
  const disputed = a.status === "disputed" || a.status === "resolved";
  const stepIdx = STEPS.findIndex((s) => s.key === a.status);

  /** Preparar → firmar con la wallet → registrar en Stellar. */
  const run = async (action: string, label: string, extra: Record<string, unknown> = {}) => {
    // Antes de mover dinero: mostrar monto y destino.
    const total = usdc(a.total_amount);
    const ask: Record<string, string> = {
      fund: `Vas a depositar ${total} en garantía.

Queda retenido hasta que apruebes la calidad; ${a.supplier_name} no puede tocarlo antes.`,
      release: `Vas a pagar ${total} a ${a.supplier_name} (menos 1 % de comisión de la plataforma).

Esta acción no se puede deshacer.`,
      resolve: `Vas a repartir el pago: ${usdc(Number(extra.to_supplier ?? 0))} para ${a.supplier_name} y el resto para ${a.buyer_name}.

Esta acción no se puede deshacer.`,
    };
    if (ask[action] && !window.confirm(ask[action])) return;
    setErr(null);
    setBusy(label);
    setLastTx(null);
    try {
      const built = await api<{ unsignedTransaction: string }>(`/api/escrow/${a.id}`, {
        body: { action, wallet: address, ...extra },
      });
      setBusy(`${label}: confirmá en tu billetera…`);
      const signedXdr = await sign(built.unsignedTransaction);
      setBusy(`${label}: registrando…`);
      const res = await api<{ txHash: string }>(`/api/escrow/${a.id}/submit`, {
        body: { action, wallet: address, signedXdr },
      });
      setLastTx(res.txHash);
      await reload();
    } catch (e) {
      setErr(plainError((e as Error).message));
    } finally {
      setBusy(null);
    }
  };

  const [creatingLot, setCreatingLot] = useState(false);
  const createLot = async () => {
    setErr(null);
    setCreatingLot(true);
    try {
      await api(`/api/lots`, { body: { wallet: address, agreement_id: a.id } });
      await reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setCreatingLot(false);
    }
  };

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl bg-ink-950 px-6 py-5 text-white">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-white/50">Pago en garantía</p>
            <p className="text-xl font-semibold tracking-tight">{usdc(a.total_amount)}</p>
          </div>
        </div>
        {a.escrow_contract_id && (
          <a href={`https://stellar.expert/explorer/testnet/contract/${a.escrow_contract_id}`} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 hover:bg-white/15">
            Ver registro público <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <div className="p-6">
        {/* Línea de tiempo */}
        {!disputed ? (
          <ol className="grid grid-cols-6 gap-1">
            {STEPS.map((s, i) => {
              const done = i < stepIdx || a.status === "released";
              const current = i === stepIdx && a.status !== "released";
              return (
                <li key={s.key} className="relative text-center">
                  {i > 0 && <span className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= stepIdx ? "bg-ink-950" : "bg-zinc-200"}`} />}
                  <div className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${
                    done ? "bg-ink-950 text-white" : current ? "bg-accent text-white ring-4 ring-accent/20" : "bg-zinc-100 text-zinc-400"}`}>
                    {done ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  <p className={`mt-2 text-[11px] leading-tight sm:text-xs ${i <= stepIdx ? "font-medium text-ink-950" : "text-zinc-400"}`}>{s.label}</p>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="flex gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
            <Scale className="h-5 w-5 shrink-0" />
            {a.status === "disputed"
              ? "Hay un desacuerdo sobre la calidad. El dinero queda congelado hasta que el árbitro decida cómo repartirlo."
              : "El árbitro decidió el reparto y el dinero ya fue enviado a cada parte."}
          </div>
        )}

        {/* Acción que corresponde a quien está conectado */}
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-canvas p-5">
          <Action a={a} role={role} insp={insp} busy={busy} run={run} reload={reload} setErr={setErr} />
          {busy && (
            <p className="mt-4 flex items-center gap-2 text-sm text-zinc-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-accent" /> {busy}
            </p>
          )}
          {lastTx && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm text-emerald-800">
              <Check className="h-4 w-4" /> Listo, quedó registrado.
              <a href={expertTx(lastTx)} target="_blank" rel="noreferrer" className="font-medium underline">Ver comprobante</a>
            </p>
          )}
          <ErrorBox msg={err} />
        </div>

        {/* Ingreso al inventario */}
        {["released", "resolved"].includes(a.status) && role === "buyer" && (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-ink-950 p-5 text-white">
            <Boxes className="h-8 w-8 text-accent-soft" />
            <div className="flex-1">
              <p className="font-semibold">{lot ? `Lote ${lot.public_code} en tu inventario` : "Ingresá la mercadería al inventario"}</p>
              <p className="text-sm text-white/60">
                {lot ? "Con historial de movimientos y pasaporte público por QR." : "Se crea un lote con las unidades aceptadas y su pasaporte verificable."}
              </p>
            </div>
            {lot ? (
              <Link href={`/inventario/${lot.id}`} className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white">Ver lote</Link>
            ) : (
              <button onClick={createLot} disabled={creatingLot} className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                {creatingLot ? "Ingresando…" : "Ingresar al inventario"}
              </button>
            )}
          </div>
        )}

        {insp && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">Control de calidad</h3>
            <Row label="Unidades recibidas">{num(insp.received_qty)}</Row>
            <Row label="Con defectos">{num(insp.nonconforming_qty)} ({num(insp.nonconforming_pct)}%)</Row>
            <Row label={`Tolerancia pactada: ${num(a.pnct_max_pct)}%`}>
              {insp.within_pnct ? <span className="text-emerald-700">Cumple ✓</span> : <span className="text-rose-700">No cumple ✗</span>}
            </Row>
            {insp.notes && <Row label="Observaciones">{insp.notes}</Row>}
          </div>
        )}

        {txs.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">Comprobantes públicos</h3>
            <p className="mt-1 text-xs text-zinc-500">Cada paso queda en un registro público (red Stellar) que cualquiera puede verificar.</p>
            <ul className="mt-3 space-y-1 text-sm">
              {txs.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-4 border-b border-zinc-100 py-2 last:border-0">
                  <span className="flex items-center gap-2 text-zinc-700"><Check className="h-4 w-4 text-emerald-600" />{TX_LABEL[t.kind] ?? t.kind}</span>
                  <a href={expertTx(t.tx_hash)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    Ver comprobante <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}

type ActionProps = {
  a: AgreementRow;
  role: "buyer" | "supplier" | "arbiter" | null;
  insp?: Inspection;
  busy: string | null;
  run: (action: string, label: string, extra?: Record<string, unknown>) => Promise<void>;
  reload: () => Promise<void> | void;
  setErr: (e: string | null) => void;
};

function Wait({ children }: { children: React.ReactNode }) {
  return <p className="flex items-center gap-2 text-sm text-zinc-600"><span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />{children}</p>;
}

function Action({ a, role, insp, busy, run, reload, setErr }: ActionProps) {
  const total = usdc(a.total_amount);
  const disputeBtn = (
    <Button variant="ghost" disabled={!!busy}
      onClick={() => run("dispute", "Abriendo desacuerdo")}>
      Reportar un problema
    </Button>
  );

  switch (a.status) {
    case "accepted":
      return role === "buyer" ? (
        <Step title="Paso 1 · Preparar el pago en garantía"
          text={`Se crea una cuenta de garantía con las reglas de este acuerdo: solo vos podés aprobar el pago, solo el proveedor puede cobrarlo y, si no se ponen de acuerdo, decide el árbitro.`}>
          <Button disabled={!!busy} onClick={() => run("deploy", "Preparando la garantía")}>Preparar garantía</Button>
        </Step>
      ) : <Wait>Esperando que el comprador prepare el pago protegido.</Wait>;

    case "escrow_created":
      return role === "buyer" ? (
        <Step title="Paso 2 · Depositar el dinero"
          text={`Depositás ${total}. El dinero queda en garantía: el proveedor sabe que existe, pero nadie puede moverlo fuera de lo pactado.`}>
          <Button disabled={!!busy} onClick={() => run("fund", "Depositando el dinero")}>Depositar {total}</Button>
        </Step>
      ) : <Wait>Esperando que el comprador deposite {total}.</Wait>;

    case "funded":
      if (role === "supplier") return <DeliverForm busy={busy} run={run} total={total} extra={disputeBtn} />;
      return role === "buyer" ? (
        <Wait>
          Tu dinero está protegido ✓. Esperando que el proveedor entregue la mercadería.
        </Wait>
      ) : <Wait>Dinero protegido. Esperando la entrega del proveedor.</Wait>;

    case "delivered":
      if (role !== "buyer") return <Wait>Entrega registrada ✓. Esperando que el comprador revise la calidad.</Wait>;
      if (!insp) return <InspectionForm a={a} reload={reload} setErr={setErr} />;
      return insp.within_pnct ? (
        <Step title="Paso 4 · Aprobar la calidad"
          text={`El control dio ${num(insp.nonconforming_pct)}% de defectos y lo pactado era hasta ${num(a.pnct_max_pct)}%: cumple. Aprobalo para habilitar el pago.`}>
          <Button disabled={!!busy} onClick={() => run("approve", "Aprobando la calidad")}>Aprobar calidad</Button>
        </Step>
      ) : (
        <Step title="Paso 4 · La calidad no cumple lo pactado"
          text={`El control dio ${num(insp.nonconforming_pct)}% de defectos y lo pactado era hasta ${num(a.pnct_max_pct)}%. El dinero queda congelado y un árbitro neutral decide cómo repartirlo.`}>
          <Button variant="danger" disabled={!!busy} onClick={() => run("dispute", "Enviando al árbitro")}>Enviar al árbitro</Button>
        </Step>
      );

    case "approved":
      return role === "buyer" ? (
        <Step title="Paso 5 · Pagarle al proveedor" text={`El dinero sale de la garantía y llega al proveedor en segundos (menos una comisión del 1% del servicio).`}>
          <Button disabled={!!busy} onClick={() => run("release", "Pagando al proveedor")}>Pagar al proveedor</Button>
        </Step>
      ) : <Wait>Calidad aprobada ✓. Esperando que el comprador libere el pago.</Wait>;

    case "released":
      return (
        <p className="text-sm font-medium text-emerald-800">
          ✅ Operación completada: la mercadería fue aceptada y el proveedor cobró.
        </p>
      );

    case "disputed":
      return role === "arbiter" ? <ResolveForm a={a} insp={insp} busy={busy} run={run} /> : (
        <Wait>Esperando la decisión del árbitro.</Wait>
      );

    case "resolved":
      return <p className="text-sm font-medium text-zinc-700">El árbitro decidió el reparto. Los comprobantes están abajo.</p>;
  }
  return null;
}

function Step({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold text-ink-950">{title}</p>
      <p className="mt-1 text-sm text-zinc-600">{text}</p>
      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function DeliverForm({ busy, run, total, extra }: {
  busy: string | null; run: ActionProps["run"]; total: string; extra: React.ReactNode;
}) {
  const [evidence, setEvidence] = useState("");
  return (
    <Step title="Paso 3 · Registrar la entrega"
      text={`Los ${total} ya están depositados y protegidos: tu cobro está garantizado. Cuando entregues la mercadería, registralo acá.`}>
      <div className="w-full">
        <Field label="Referencia de entrega (remito, guía, factura)">
          <input className={inputCls} value={evidence} onChange={(e) => setEvidence(e.target.value)}
            placeholder="Ej. Remito 0001-00012345" />
        </Field>
      </div>
      <Button disabled={!!busy} onClick={() => run("deliver", "Registrando entrega", { evidence })}>
        Marcar como entregado
      </Button>
      {extra}
    </Step>
  );
}

function InspectionForm({ a, reload, setErr }: {
  a: AgreementRow; reload: ActionProps["reload"]; setErr: ActionProps["setErr"];
}) {
  const { address } = useWallet();
  const [received, setReceived] = useState(String(a.quantity));
  const [bad, setBad] = useState("0");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const pct = Number(received) > 0 ? (Number(bad) / Number(received)) * 100 : 0;
  const ok = pct <= Number(a.pnct_max_pct);

  return (
    <div>
      <p className="font-semibold text-ink-950">Paso 4 · Control de calidad</p>
      <p className="mt-1 text-sm text-zinc-600">
        Contá cuántas unidades recibiste y cuántas tienen defectos. La app compara el resultado con la tolerancia pactada y te dice qué corresponde.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Field label="Unidades recibidas">
          <input className={inputCls} type="number" min="0" value={received} onChange={(e) => setReceived(e.target.value)} />
        </Field>
        <Field label="Unidades con defectos">
          <input className={inputCls} type="number" min="0" value={bad} onChange={(e) => setBad(e.target.value)} />
        </Field>
        <Field label="Observaciones">
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <p className={`mt-3 text-sm font-medium ${ok ? "text-emerald-700" : "text-rose-700"}`}>
        {num(pct)}% con defectos · tolerancia {num(a.pnct_max_pct)}% → {ok ? "cumple ✓" : "no cumple ✗"}
      </p>
      <div className="mt-3">
        <Button disabled={saving} onClick={async () => {
          setSaving(true);
          setErr(null);
          try {
            await api(`/api/agreements/${a.id}/inspection`, {
              body: { wallet: address, received_qty: received, nonconforming_qty: bad, notes },
            });
            await reload();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setSaving(false);
          }
        }}>
          {saving ? "Guardando…" : "Guardar control"}
        </Button>
      </div>
    </div>
  );
}

function ResolveForm({ a, insp, busy, run }: {
  a: AgreementRow; insp?: Inspection; busy: string | null; run: ActionProps["run"];
}) {
  const total = Number(a.total_amount);
  // Sugerencia: pagar solo la proporción conforme.
  const suggested = insp ? Math.round(total * (1 - Number(insp.nonconforming_pct) / 100) * 1e7) / 1e7 : total / 2;
  const [toSupplier, setToSupplier] = useState(String(suggested));
  const toBuyer = Math.max(0, Math.round((total - Number(toSupplier)) * 1e7) / 1e7);

  return (
    <Step title="Decidir el reparto"
      text={`Decidí cómo se reparten los ${usdc(total)} en garantía. Te sugerimos pagarle al proveedor solo la parte sin defectos según el control de calidad.`}>
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <Field label={`Para el proveedor (${a.supplier_name})`}>
          <input className={inputCls} type="number" min="0" step="any" max={total}
            value={toSupplier} onChange={(e) => setToSupplier(e.target.value)} />
        </Field>
        <Field label={`Reintegro al comprador (${a.buyer_name})`}>
          <input className={inputCls} value={usdc(toBuyer)} disabled />
        </Field>
      </div>
      <Button disabled={!!busy} onClick={() => run("resolve", "Repartiendo el dinero", { to_supplier: toSupplier })}>
        Confirmar reparto
      </Button>
    </Step>
  );
}

/** Traduce los errores técnicos más comunes de la red a lenguaje simple. */
function plainError(msg: string) {
  if (/insufficient.?balance|underfunded|tx_insufficient_fee|op_underfunded/i.test(msg))
    return "No alcanza el saldo. Revisá en Inicio que tu cuenta tenga saldo para comisiones y los dólares necesarios.";
  if (/not.?found|no_account|op_no_source_account|account.*(does not exist|missing)/i.test(msg))
    return "Tu cuenta todavía no está activada. Activala desde Inicio → Mi cuenta.";
  if (/trustline|no_trust/i.test(msg))
    return "Tu cuenta no tiene habilitados los dólares digitales. Habilitalos desde Inicio → Mi cuenta.";
  if (/tx_too_late|expired|timeout/i.test(msg)) return "La confirmación tardó demasiado y venció. Volvé a intentarlo.";
  if (/network|passphrase/i.test(msg)) return "Tu billetera está en otra red. Cambiala a modo de pruebas (Testnet).";
  return msg;
}
