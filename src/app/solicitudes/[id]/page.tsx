"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  Row,
} from "@/components/ui";
import { api, fecha, num, usdc, type OfferRow, type RequestRow } from "@/lib/api";

type Detail = {
  request: RequestRow;
  offers: OfferRow[];
  agreement: { id: string } | null;
};

export default function SolicitudDetallePage() {
  return (
    <RequireProfile roles={["buyer", "supplier"]}>
      <SolicitudDetalle />
    </RequireProfile>
  );
}

function SolicitudDetalle() {
  const { id } = useParams<{ id: string }>();
  const { address, profile } = useWallet();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api<Detail>(`/api/requests/${id}?wallet=${address}`)
        .then(setD)
        .catch((e: Error) => setErr(e.message)),
    [id, address],
  );

  useEffect(() => {
    let cancelled = false;
    api<Detail>(`/api/requests/${id}?wallet=${address}`)
      .then((r) => !cancelled && setD(r))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => {
      cancelled = true;
    };
  }, [id, address]);

  if (!d)
    return (
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        {err ? <ErrorBox msg={err} /> : <p className="text-sm text-slate-500">Cargando…</p>}
      </main>
    );

  const r = d.request;
  const isOwner = r.buyer_wallet === address;
  const isSupplier = profile?.role === "supplier";

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Link href="/solicitudes" className="text-sm text-emerald-700 hover:underline">
        ← Volver
      </Link>
      <div className="mt-3 flex items-start justify-between gap-4">
        <PageTitle title={`${num(r.quantity)} ${r.unit} · ${r.product}`} subtitle={`Solicitud de ${r.buyer_name}`} />
        <Badge status={r.status} />
      </div>

      {d.agreement && (
        <p className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Esta solicitud ya tiene un acuerdo formalizado.{" "}
          <Link href={`/acuerdos/${d.agreement.id}`} className="font-semibold underline">
            Ver acuerdo →
          </Link>
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold text-slate-900">Condiciones solicitadas</h2>
          <Row label="Cantidad">{num(r.quantity)} {r.unit}</Row>
          <Row label="PNCT (no conforme tolerado)">{num(r.pnct_max_pct)}%</Row>
          <Row label="Especificación de calidad">{r.quality_spec || "—"}</Row>
          <Row label="Condiciones de entrega">{r.delivery_terms || "—"}</Row>
          <Row label="Fecha límite">{fecha(r.delivery_deadline)}</Row>
          <Row label="Precio unitario máx.">{r.max_unit_price ? usdc(r.max_unit_price) : "—"}</Row>
        </Card>

        {isSupplier && r.status === "open" && (
          <OfferForm request={r} existing={d.offers[0]} onDone={load} />
        )}
        {isSupplier && r.status !== "open" && d.offers[0] && (
          <Card>
            <h2 className="mb-2 font-semibold text-slate-900">Tu oferta</h2>
            <OfferSummary o={d.offers[0]} />
          </Card>
        )}
      </div>

      {isOwner && (
        <OffersForBuyer offers={d.offers} open={r.status === "open"} />
      )}
    </main>
  );
}

function OfferSummary({ o }: { o: OfferRow }) {
  return (
    <>
      <Row label="Estado"><Badge status={o.status} /></Row>
      <Row label="Precio unitario">{usdc(o.unit_price)}</Row>
      <Row label="Total">{usdc(o.total_price)}</Row>
      <Row label="Plazo de entrega">{o.lead_time_days} días</Row>
      <Row label="Condiciones">{o.terms || "—"}</Row>
    </>
  );
}

function OfferForm({
  request,
  existing,
  onDone,
}: {
  request: RequestRow;
  existing?: OfferRow;
  onDone: () => void;
}) {
  const { address } = useWallet();
  const [unit, setUnit] = useState(existing ? String(existing.unit_price) : "");
  const [days, setDays] = useState(existing ? String(existing.lead_time_days) : "7");
  const [terms, setTerms] = useState(existing?.terms ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const total = Number(unit) * Number(request.quantity);

  return (
    <Card>
      <h2 className="font-semibold text-slate-900">{existing ? "Tu oferta (podés actualizarla)" : "Enviar oferta"}</h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          setOk(false);
          try {
            await api(`/api/requests/${request.id}/offers`, {
              body: { wallet: address, unit_price: unit, lead_time_days: days, terms },
            });
            setOk(true);
            onDone();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio unitario (USDC)">
            <input className={inputCls} type="number" min="0" step="any" value={unit}
              onChange={(e) => setUnit(e.target.value)} required />
          </Field>
          <Field label="Plazo de entrega (días)">
            <input className={inputCls} type="number" min="0" value={days}
              onChange={(e) => setDays(e.target.value)} required />
          </Field>
        </div>
        <Field label="Condiciones comerciales">
          <textarea className={inputCls} rows={2} value={terms} onChange={(e) => setTerms(e.target.value)}
            placeholder="Ej. Incluye transporte. Garantía de reposición de unidades defectuosas." />
        </Field>
        <p className="text-sm text-slate-600">
          Total de la oferta:{" "}
          <b>{Number.isFinite(total) && total > 0 ? usdc(total) : "—"}</b>
        </p>
        <p className="text-xs text-slate-500">
          Al enviar, aceptás las condiciones de la solicitud, incluido el PNCT de{" "}
          {num(request.pnct_max_pct)}%.
        </p>
        <Button type="submit" disabled={busy}>{busy ? "Enviando…" : existing ? "Actualizar oferta" : "Enviar oferta"}</Button>
        {ok && <p className="text-sm text-emerald-700">Oferta enviada ✓</p>}
        <ErrorBox msg={err} />
      </form>
    </Card>
  );
}

function OffersForBuyer({ offers, open }: { offers: OfferRow[]; open: boolean }) {
  const { address } = useWallet();
  const router = useRouter();
  const [arbiters, setArbiters] = useState<{ wallet: string; name: string }[]>([]);
  const [arbiter, setArbiter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api<{ wallet: string; name: string }[]>("/api/companies?role=arbiter")
      .then((a) => {
        setArbiters(a);
        if (a[0]) setArbiter(a[0].wallet);
      })
      .catch(() => {});
  }, []);

  const best = offers.length ? Math.min(...offers.map((o) => Number(o.total_price))) : 0;

  return (
    <div className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-slate-900">
        Ofertas recibidas ({offers.length})
      </h2>
      {offers.length === 0 ? (
        <Empty>Todavía no hay ofertas. Los proveedores verán tu solicitud en “Solicitudes abiertas”.</Empty>
      ) : (
        <>
          {open && (
            <Card className="mb-4">
              <Field label="Árbitro para resolver disputas"
                hint="Tercero independiente que decide el reparto de fondos si la calidad no cumple el PNCT.">
                <select className={inputCls} value={arbiter} onChange={(e) => setArbiter(e.target.value)}>
                  {arbiters.length === 0 && <option value="">No hay árbitros registrados</option>}
                  {arbiters.map((a) => (
                    <option key={a.wallet} value={a.wallet}>{a.name}</option>
                  ))}
                </select>
              </Field>
            </Card>
          )}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3">Proveedor</th>
                  <th className="px-4 py-3">Precio unit.</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Plazo</th>
                  <th className="px-4 py-3">Condiciones</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {offers.map((o) => (
                  <tr key={o.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {o.supplier_name}
                      {Number(o.total_price) === best && offers.length > 1 && (
                        <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800">
                          menor precio
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{usdc(o.unit_price)}</td>
                    <td className="px-4 py-3 font-semibold">{usdc(o.total_price)}</td>
                    <td className="px-4 py-3">{o.lead_time_days} días</td>
                    <td className="px-4 py-3 text-slate-600">{o.terms || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      {open ? (
                        <Button
                          disabled={busy !== null || !arbiter}
                          onClick={async () => {
                            setBusy(o.id);
                            setErr(null);
                            try {
                              const a = await api<{ id: string }>(`/api/offers/${o.id}/accept`, {
                                body: { wallet: address, arbiter_wallet: arbiter },
                              });
                              router.push(`/acuerdos/${a.id}`);
                            } catch (e) {
                              setErr((e as Error).message);
                              setBusy(null);
                            }
                          }}
                        >
                          {busy === o.id ? "Formalizando…" : "Aceptar oferta"}
                        </Button>
                      ) : (
                        <Badge status={o.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ErrorBox msg={err} />
        </>
      )}
    </div>
  );
}
