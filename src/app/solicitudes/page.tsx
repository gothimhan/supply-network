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
  Loading,
  Page,
  PageTitle,
} from "@/components/ui";
import { ArrowRight, Inbox, Plus } from "lucide-react";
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
    <Page wide>
      <div>
        <PageTitle
          eyebrow={isBuyer ? "Compras" : "Oportunidades"}
          actions={isBuyer && !showForm ? <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Nueva compra</Button> : undefined}
          title={isBuyer ? "Mis compras" : "Empresas buscando proveedor"}
          subtitle={
            isBuyer
              ? "Publicá lo que necesitás comprar. Los proveedores te envían ofertas."
              : "Empresas que buscan proveedor. Elegí una y enviá tu oferta."
          }
        />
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
        <Loading />
      ) : rows.length === 0 ? (
        <Empty icon={<Inbox className="h-5 w-5" />}>
          {isBuyer
            ? "Todavía no publicaste ninguna compra. Tocá “Nueva compra” para empezar."
            : "No hay solicitudes abiertas en este momento."}
        </Empty>
      ) : (
        <Card className="p-0">
          {rows.map((r) => (
            <Link key={r.id} href={`/solicitudes/${r.id}`}
              className="group flex items-center gap-4 border-b border-zinc-100 px-5 py-4 last:border-0 hover:bg-zinc-50">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink-950">{r.product}</p>
                <p className="mt-0.5 text-sm text-zinc-500">
                  {!isBuyer && <>{r.buyer_name} · </>}{num(r.quantity)} {r.unit} · defectos tolerados hasta {num(r.pnct_max_pct)}% · entrega {fecha(r.delivery_deadline)}
                </p>
              </div>
              {isBuyer && (
                <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline ${(r.offers?.[0]?.count ?? 0) > 0 && r.status === "open" ? "bg-accent text-white" : "bg-zinc-100 text-zinc-500"}`}>
                  {r.offers?.[0]?.count ?? 0} oferta(s)
                </span>
              )}
              <Badge status={r.status} />
              <ArrowRight className="h-4 w-4 text-zinc-300 group-hover:text-accent" />
            </Link>
          ))}
        </Card>
      )}
    </Page>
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
      <h2 className="text-lg font-semibold text-ink-950">¿Qué necesitás comprar?</h2>
      <p className="mt-1 text-sm text-zinc-500">Los proveedores van a ver esto y te van a mandar ofertas.</p>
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
          hint="Qué tiene que cumplir cada unidad para aceptarla (medidas, material, norma…).">
          <textarea className={inputCls} rows={2} value={f.quality_spec}
            onChange={set("quality_spec")} />
        </Field>
        <Field label="Defectos tolerados (%)"
          hint="Si al recibir, el % de unidades con defectos es igual o menor, se paga. Si es mayor, decide un árbitro neutral.">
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
          <Field label="Precio máximo por unidad (USD)" hint="Opcional">
            <input className={inputCls} type="number" min="0" step="any"
              value={f.max_unit_price} onChange={set("max_unit_price")} />
          </Field>
        </div>
        <div className="flex gap-3 md:col-span-2">
          <Button type="submit" disabled={busy}>{busy ? "Publicando…" : "Publicar compra"}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        </div>
        <div className="md:col-span-2"><ErrorBox msg={err} /></div>
      </form>
    </Card>
  );
}
