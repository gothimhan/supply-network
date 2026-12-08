"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  inputCls,
  PageTitle,
} from "@/components/ui";
import { api, fecha, num, type RequestRow } from "@/lib/api";

export default function SolicitudesPage() {
  return (
    <RequireProfile roles={["buyer", "supplier"]}>
      <Solicitudes />
    </RequireProfile>
  );
}

function Solicitudes() {
  const { address, profile } = useWallet();
  const isBuyer = profile?.role === "buyer";
  const [rows, setRows] = useState<RequestRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await api<RequestRow[]>(isBuyer ? `/api/requests?mine=${address}` : "/api/requests"));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [address, isBuyer]);

  useEffect(() => {
    let cancelled = false;
    api<RequestRow[]>(isBuyer ? `/api/requests?mine=${address}` : "/api/requests")
      .then((r) => !cancelled && setRows(r))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => {
      cancelled = true;
    };
  }, [address, isBuyer]);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <div className="flex items-start justify-between gap-4">
        <PageTitle
          title={isBuyer ? "Mis solicitudes de abastecimiento" : "Solicitudes abiertas"}
          subtitle={
            isBuyer
              ? "Publicá lo que necesitás comprar. Los proveedores te envían ofertas."
              : "Empresas que buscan proveedor. Elegí una y enviá tu oferta."
          }
        />
        {isBuyer && !showForm && (
          <Button onClick={() => setShowForm(true)}>+ Nueva solicitud</Button>
        )}
      </div>

      {isBuyer && showForm && (
        <NewRequestForm
          onDone={() => {
            setShowForm(false);
            load();
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <ErrorBox msg={err} />
      {!rows ? (
        <p className="text-sm text-slate-500">Cargando…</p>
      ) : rows.length === 0 ? (
        <Empty>
          {isBuyer
            ? "Todavía no publicaste solicitudes."
            : "No hay solicitudes abiertas en este momento."}
        </Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Link key={r.id} href={`/solicitudes/${r.id}`} className="block">
              <Card className="transition hover:border-emerald-400">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {num(r.quantity)} {r.unit} · {r.product}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {!isBuyer && <>{r.buyer_name} · </>}PNCT máx. {num(r.pnct_max_pct)}% ·
                      Entrega: {fecha(r.delivery_deadline)}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge status={r.status} />
                    {isBuyer && (
                      <p className="mt-2 text-xs text-slate-500">
                        {r.offers?.[0]?.count ?? 0} oferta(s)
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

function NewRequestForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { address } = useWallet();
  const [f, setF] = useState({
    product: "",
    quantity: "1000",
    unit: "unidades",
    quality_spec: "",
    pnct_max_pct: "2",
    delivery_terms: "",
    delivery_deadline: "",
    max_unit_price: "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <Card className="mb-6">
      <h2 className="text-lg font-semibold text-slate-900">Nueva solicitud</h2>
      <form
        className="mt-4 grid gap-4 md:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          try {
            await api("/api/requests", { body: { ...f, wallet: address } });
            onDone();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Producto">
          <input className={inputCls} value={f.product} onChange={set("product")}
            placeholder="Ej. Botellas PET 500 ml" required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cantidad">
            <input className={inputCls} type="number" min="1" step="any"
              value={f.quantity} onChange={set("quantity")} required />
          </Field>
          <Field label="Unidad">
            <input className={inputCls} value={f.unit} onChange={set("unit")} />
          </Field>
        </div>
        <Field label="Especificación de calidad"
          hint="Qué hace que una unidad sea conforme (medidas, material, norma…).">
          <textarea className={inputCls} rows={2} value={f.quality_spec}
            onChange={set("quality_spec")} />
        </Field>
        <Field label="PNCT: % no conforme tolerado"
          hint="Si en la inspección el % de unidades defectuosas es igual o menor, se paga. Si es mayor, se abre disputa.">
          <input className={inputCls} type="number" min="0" max="100" step="any"
            value={f.pnct_max_pct} onChange={set("pnct_max_pct")} required />
        </Field>
        <Field label="Condiciones de entrega">
          <input className={inputCls} value={f.delivery_terms} onChange={set("delivery_terms")}
            placeholder="Ej. Puesto en bodega del comprador, San José" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha límite de entrega">
            <input className={inputCls} type="date" value={f.delivery_deadline}
              onChange={set("delivery_deadline")} />
          </Field>
          <Field label="Precio unitario máx. (USDC)" hint="Opcional">
            <input className={inputCls} type="number" min="0" step="any"
              value={f.max_unit_price} onChange={set("max_unit_price")} />
          </Field>
        </div>
        <div className="flex gap-3 md:col-span-2">
          <Button type="submit" disabled={busy}>{busy ? "Publicando…" : "Publicar solicitud"}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        </div>
        <div className="md:col-span-2"><ErrorBox msg={err} /></div>
      </form>
    </Card>
  );
}
