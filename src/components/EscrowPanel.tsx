"use client";

import { useState } from "react";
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
  { key: "accepted", label: "Acuerdo" },
  { key: "escrow_created", label: "Escrow creado" },
  { key: "funded", label: "USDC depositado" },
  { key: "delivered", label: "Entregado" },
  { key: "approved", label: "Aprobado" },
  { key: "released", label: "Pago liberado" },
];

const TX_LABEL: Record<string, string> = {
  deploy: "Escrow creado",
  fund: "Depósito de USDC",
  deliver: "Entrega registrada",
  approve: "Recepción aprobada",
  release: "Pago liberado",
  dispute: "Disputa abierta",
  resolve: "Disputa resuelta",
  seal: "Sello del lote",
};

export function EscrowPanel({
  a,
  inspections,
  txs,
  reload,
}: {
  a: AgreementRow;
  inspections: Inspection[];
  txs: Tx[];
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

  /** Construir → firmar con Freighter → enviar a Stellar. */
  const run = async (action: string, label: string, extra: Record<string, unknown> = {}) => {
    setErr(null);
    setBusy(label);
    setLastTx(null);
    try {
      const built = await api<{ unsignedTransaction: string }>(`/api/escrow/${a.id}`, {
        body: { action, wallet: address, ...extra },
      });
      setBusy(`${label}: firmá en Freighter…`);
      const signedXdr = await sign(built.unsignedTransaction);
      setBusy(`${label}: enviando a Stellar…`);
      const res = await api<{ txHash: string }>(`/api/escrow/${a.id}/submit`, {
        body: { action, wallet: address, signedXdr },
      });
      setLastTx(res.txHash);
      await reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Pago protegido · escrow en Stellar</h2>
        {a.escrow_contract_id && (
          <a
            href={`https://stellar.expert/explorer/testnet/contract/${a.escrow_contract_id}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-xs text-emerald-700 hover:underline"
          >
            Contrato {a.escrow_contract_id.slice(0, 6)}…{a.escrow_contract_id.slice(-6)} ↗
          </a>
        )}
      </div>

      {/* Línea de tiempo */}
      {!disputed ? (
        <ol className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STEPS.map((s, i) => (
            <li key={s.key} className="text-center">
              <div
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                  i <= stepIdx ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {i < stepIdx || a.status === "released" ? "✓" : i + 1}
              </div>
              <p className={`mt-1 text-xs ${i <= stepIdx ? "text-slate-900" : "text-slate-400"}`}>{s.label}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {a.status === "disputed"
            ? "⚖️ Operación en disputa: los fondos están congelados en el escrow hasta que el árbitro decida el reparto."
            : "⚖️ Disputa resuelta por el árbitro: los fondos fueron distribuidos según su decisión."}
        </p>
      )}

      {/* Acción que corresponde a quien está conectado */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
        <Action
          a={a}
          role={role}
          insp={insp}
          busy={busy}
          run={run}
          reload={reload}
          setErr={setErr}
        />
        {busy && <p className="mt-3 text-sm text-slate-600">⏳ {busy}</p>}
        {lastTx && (
          <p className="mt-3 text-sm text-emerald-700">
            ✓ Confirmado en Stellar:{" "}
            <a href={expertTx(lastTx)} target="_blank" rel="noreferrer" className="font-mono underline">
              {lastTx.slice(0, 12)}… ↗
            </a>
          </p>
        )}
        <ErrorBox msg={err} />
      </div>

      {insp && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-700">Inspección de calidad</h3>
          <Row label="Unidades recibidas">{num(insp.received_qty)}</Row>
          <Row label="No conformes">{num(insp.nonconforming_qty)} ({num(insp.nonconforming_pct)}%)</Row>
          <Row label={`Resultado vs PNCT ${num(a.pnct_max_pct)}%`}>
            {insp.within_pnct ? (
              <span className="text-emerald-700">Cumple ✓</span>
            ) : (
              <span className="text-red-700">No cumple ✗</span>
            )}
          </Row>
          {insp.notes && <Row label="Observaciones">{insp.notes}</Row>}
        </div>
      )}

      {txs.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-700">Transacciones verificables en Stellar</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {txs.map((t) => (
              <li key={t.id} className="flex justify-between gap-4 border-b border-slate-100 py-1.5">
                <span className="text-slate-600">{TX_LABEL[t.kind] ?? t.kind}</span>
                <a href={expertTx(t.tx_hash)} target="_blank" rel="noreferrer"
                  className="font-mono text-emerald-700 hover:underline">
                  {t.tx_hash.slice(0, 16)}… ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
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
  return <p className="text-sm text-slate-600">⏳ {children}</p>;
}

function Action({ a, role, insp, busy, run, reload, setErr }: ActionProps) {
  const total = usdc(a.total_amount);
  const disputeBtn = (
    <Button variant="ghost" disabled={!!busy}
      onClick={() => run("dispute", "Abriendo disputa")}>
      Abrir disputa
    </Button>
  );

  switch (a.status) {
    case "accepted":
      return role === "buyer" ? (
        <Step title="1. Crear el escrow"
          text={`Se crea en Stellar un contrato de Trustless Work con las reglas de este acuerdo: vos aprobás y liberás, el proveedor cobra y el árbitro resuelve disputas.`}>
          <Button disabled={!!busy} onClick={() => run("deploy", "Creando escrow")}>Crear escrow</Button>
        </Step>
      ) : <Wait>Esperando que el comprador cree el escrow.</Wait>;

    case "escrow_created":
      return role === "buyer" ? (
        <Step title="2. Depositar los fondos"
          text={`Depositás ${total} en el escrow. Quedan bloqueados: nadie puede moverlos fuera de las reglas pactadas.`}>
          <Button disabled={!!busy} onClick={() => run("fund", "Depositando USDC")}>Depositar {total}</Button>
        </Step>
      ) : <Wait>Esperando que el comprador deposite {total} en el escrow.</Wait>;

    case "funded":
      if (role === "supplier") return <DeliverForm busy={busy} run={run} total={total} extra={disputeBtn} />;
      return role === "buyer" ? (
        <Wait>
          Fondos asegurados en el escrow ✓. Esperando que el proveedor registre la entrega.
        </Wait>
      ) : <Wait>Fondos asegurados. Esperando la entrega del proveedor.</Wait>;

    case "delivered":
      if (role !== "buyer") return <Wait>Entrega registrada ✓. Esperando la inspección de calidad del comprador.</Wait>;
      if (!insp) return <InspectionForm a={a} reload={reload} setErr={setErr} />;
      return insp.within_pnct ? (
        <Step title="4. Aprobar la recepción"
          text={`La inspección dio ${num(insp.nonconforming_pct)}% no conforme, dentro del PNCT de ${num(a.pnct_max_pct)}%. Aprobá el hito para habilitar el pago.`}>
          <Button disabled={!!busy} onClick={() => run("approve", "Aprobando recepción")}>Aprobar recepción</Button>
        </Step>
      ) : (
        <Step title="4. La calidad no cumple lo pactado"
          text={`La inspección dio ${num(insp.nonconforming_pct)}% no conforme y el PNCT es ${num(a.pnct_max_pct)}%. Según el acuerdo corresponde abrir una disputa: los fondos quedan congelados y decide el árbitro.`}>
          <Button variant="danger" disabled={!!busy} onClick={() => run("dispute", "Abriendo disputa")}>Abrir disputa</Button>
        </Step>
      );

    case "approved":
      return role === "buyer" ? (
        <Step title="5. Liberar el pago" text={`Se transfieren los fondos del escrow al proveedor (menos comisiones de plataforma).`}>
          <Button disabled={!!busy} onClick={() => run("release", "Liberando pago")}>Liberar pago al proveedor</Button>
        </Step>
      ) : <Wait>Recepción aprobada ✓. Esperando que el comprador libere el pago.</Wait>;

    case "released":
      return (
        <p className="text-sm font-medium text-emerald-800">
          ✅ Operación completada: el proveedor cobró y la mercadería fue aceptada. El lote queda listo para
          incorporarse al inventario.
        </p>
      );

    case "disputed":
      return role === "arbiter" ? <ResolveForm a={a} insp={insp} busy={busy} run={run} /> : (
        <Wait>Esperando la decisión del árbitro.</Wait>
      );

    case "resolved":
      return <p className="text-sm font-medium text-slate-700">El árbitro resolvió la disputa. Ver transacciones abajo.</p>;
  }
  return null;
}

function Step({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{text}</p>
      <div className="mt-4 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function DeliverForm({ busy, run, total, extra }: {
  busy: string | null; run: ActionProps["run"]; total: string; extra: React.ReactNode;
}) {
  const [evidence, setEvidence] = useState("");
  return (
    <Step title="3. Registrar la entrega"
      text={`Los ${total} ya están asegurados en el escrow. Cuando entregues la mercadería, registralo acá.`}>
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
      <p className="font-semibold text-slate-900">4. Inspección de calidad</p>
      <p className="mt-1 text-sm text-slate-600">
        Registrá cuántas unidades recibiste y cuántas no cumplen la especificación. El contrato no inspecciona
        nada: usa este dato y la regla del PNCT pactada.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Field label="Unidades recibidas">
          <input className={inputCls} type="number" min="0" value={received} onChange={(e) => setReceived(e.target.value)} />
        </Field>
        <Field label="Unidades no conformes">
          <input className={inputCls} type="number" min="0" value={bad} onChange={(e) => setBad(e.target.value)} />
        </Field>
        <Field label="Observaciones">
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <p className={`mt-3 text-sm font-medium ${ok ? "text-emerald-700" : "text-red-700"}`}>
        {num(pct)}% no conforme · PNCT {num(a.pnct_max_pct)}% → {ok ? "cumple ✓" : "no cumple ✗"}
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
          {saving ? "Guardando…" : "Registrar inspección"}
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
    <Step title="Resolver la disputa (árbitro)"
      text={`Decidí cómo se reparten los ${usdc(total)} del escrow. La sugerencia paga al proveedor solo la proporción conforme según la inspección.`}>
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <Field label={`Para el proveedor (${a.supplier_name})`}>
          <input className={inputCls} type="number" min="0" step="any" max={total}
            value={toSupplier} onChange={(e) => setToSupplier(e.target.value)} />
        </Field>
        <Field label={`Reintegro al comprador (${a.buyer_name})`}>
          <input className={inputCls} value={usdc(toBuyer)} disabled />
        </Field>
      </div>
      <Button disabled={!!busy} onClick={() => run("resolve", "Resolviendo disputa", { to_supplier: toSupplier })}>
        Resolver y distribuir fondos
      </Button>
    </Step>
  );
}
