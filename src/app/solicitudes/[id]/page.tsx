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
  Loading,
  Page,
  PageTitle,
  Row,
} from "@/components/ui";
import { ArrowLeft, Award, Inbox } from "lucide-react";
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
      <Page>{err ? <ErrorBox msg={err} /> : <Loading />}</Page>
    );

  const r = d.request;
  const isOwner = r.buyer_wallet === address;
  const isSupplier = profile?.role === "supplier";

  return (
    <Page wide>
      <Link href="/solicitudes" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-ink-950">
        <ArrowLeft className="h-4 w-4" /> {isSupplier ? "Oportunidades" : "Mis compras"}
      </Link>
      <div className="mt-4">
        <PageTitle eyebrow={`Compra de ${r.buyer_name}`} title={`${num(r.quantity)} ${r.unit} de ${r.product}`}
          actions={<Badge status={r.status} />} />
      </div>

      {d.agreement && (
        <p className="mb-6 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          Esta compra ya tiene un acuerdo firmado.{" "}
          <Link href={`/acuerdos/${d.agreement.id}`} className="font-semibold underline">
            Ver acuerdo →
          </Link>
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold text-ink-950">Lo que se pide</h2>
          <Row label="Cantidad">{num(r.quantity)} {r.unit}</Row>
          <Row label="Defectos tolerados">hasta {num(r.pnct_max_pct)}%</Row>
          <Row label="Calidad exigida">{r.quality_spec || "—"}</Row>
          <Row label="Entrega">{r.delivery_terms || "—"}</Row>
          <Row label="Fecha límite">{fecha(r.delivery_deadline)}</Row>
          <Row label="Precio máximo por unidad">{r.max_unit_price ? usdc(r.max_unit_price) : "—"}</Row>
        </Card>

        {isSupplier && r.status === "open" && (
          <OfferForm request={r} existing={d.offers[0]} onDone={load} />
        )}
        {isSupplier && r.status !== "open" && d.offers[0] && (
          <Card>
            <h2 className="mb-2 font-semibold text-ink-950">Tu oferta</h2>
            <OfferSummary o={d.offers[0]} />
          </Card>
        )}
      </div>

      {isOwner && (
        <OffersForBuyer offers={d.offers} open={r.status === "open"} />
      )}
    </Page>
  );
}

function OfferSummary({ o }: { o: OfferRow }) {
  return (
    <>
      <Row label="Estado"><Badge status={o.status} /></Row>
      <Row label="Precio por unidad">{usdc(o.unit_price)}</Row>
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
      <h2 className="font-semibold text-ink-950">{existing ? "Tu oferta (podés actualizarla)" : "Hacé tu oferta"}</h2>
      <p className="mt-1 text-sm text-zinc-500">Si te eligen, el comprador deposita el pago antes de que entregues: tu cobro queda garantizado.</p>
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
          <Field label="Precio por unidad (USD)">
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
        <p className="text-sm text-zinc-600">
          Total de la oferta:{" "}
          <b>{Number.isFinite(total) && total > 0 ? usdc(total) : "—"}</b>
        </p>
        <p className="text-xs text-zinc-500">
          Al enviar, aceptás las condiciones de la compra, incluida la tolerancia de defectos de{" "}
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
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">
        Ofertas recibidas ({offers.length})
      </h2>
      {offers.length === 0 ? (
        <Empty icon={<Inbox className="h-5 w-5" />}>Todavía no hay ofertas. Los proveedores ya pueden ver tu compra.</Empty>
      ) : (
        <>
          {open && (
            <Card className="mb-4">
              <Field label="Árbitro en caso de desacuerdo"
                hint="Una empresa neutral que decide cómo repartir el dinero si la calidad no cumple lo pactado.">
                <select className={inputCls} value={arbiter} onChange={(e) => setArbiter(e.target.value)}>
                  {arbiters.length === 0 && <option value="">No hay árbitros registrados</option>}
                  {arbiters.map((a) => (
                    <option key={a.wallet} value={a.wallet}>{a.name}</option>
                  ))}
                </select>
              </Field>
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-2">
                {offers.map((o) => (
                  <Card key={o.id} className={Number(o.total_price) === best && offers.length > 1 ? "ring-2 ring-accent" : ""}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink-950">{o.supplier_name}</p>
                        <p className="text-xs text-zinc-500">Entrega en {o.lead_time_days} días</p>
                      </div>
                      {Number(o.total_price) === best && offers.length > 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-ink-950">
                          <Award className="h-3.5 w-3.5" /> Mejor precio
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-3xl font-semibold tracking-tight text-ink-950">{usdc(o.total_price)}</p>
                    <p className="text-sm text-zinc-500">{usdc(o.unit_price)} por unidad</p>
                    {o.terms && <p className="mt-3 rounded-xl bg-canvas p-3 text-sm text-zinc-600">{o.terms}</p>}
                    <div className="mt-4">
                      {open ? (
                        <Button className="w-full"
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
                          {busy === o.id ? "Firmando el acuerdo…" : "Elegir esta oferta"}
                        </Button>
                      ) : (
                        <Badge status={o.status} />
                      )}
                    </div>
                  </Card>
                ))}
          </div>
          <ErrorBox msg={err} />
        </>
      )}
    </div>
  );
}
