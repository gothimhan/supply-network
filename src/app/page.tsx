"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  Lock,
  QrCode,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/AppShell";
import { ProfileForm } from "@/components/ProfileForm";
import { WalletPanel } from "@/components/WalletPanel";
import { ROLE_LABEL, useWallet, type Role } from "@/components/WalletProvider";
import { Badge, Card, Page, PageTitle, SectionTitle, Stat } from "@/components/ui";
import { api, num, usdc, type AgreementRow, type RequestRow } from "@/lib/api";

export default function Home() {
  const { address, profile } = useWallet();
  if (!address) return <Landing />;
  if (!profile) return <Onboarding />;
  return <Dashboard role={profile.role} company={profile.company} />;
}

/* ───────────────────────── Presentación ───────────────────────── */

const HOW = [
  { icon: FileSignature, title: "Acuerdan", text: "Precio, cantidad y % de defectos tolerado (PNCT). Queda una huella digital del acuerdo." },
  { icon: Lock, title: "El pago se protege", text: "El comprador deposita USDC en un escrow en Stellar. Nadie puede moverlo fuera de las reglas." },
  { icon: ClipboardCheck, title: "Se inspecciona", text: "Si los defectos están dentro del PNCT, el pago se libera. Si no, decide un árbitro." },
  { icon: QrCode, title: "Lote trazable", text: "La mercadería aceptada entra al inventario con un pasaporte público verificable por QR." },
];

function Landing() {
  const { connect, connecting, error, hasFreighter } = useWallet();
  return (
    <div className="flex min-h-screen flex-col bg-ink-950 text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo light />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Stellar Testnet
        </span>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-14 px-6 pb-16 pt-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">
            <ShieldCheck className="h-3.5 w-3.5 text-lime-brand" /> Escrow de Trustless Work · USDC en Stellar
          </p>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-[56px]">
            Comprá a proveedores <span className="text-lime-brand">sin pagar a ciegas</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/65">
            Ni el comprador paga por adelantado sin garantía, ni el proveedor entrega sin garantía de cobro.
            El dinero queda protegido y se libera solo si la calidad cumple lo pactado.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button onClick={connect} disabled={connecting}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-brand px-6 py-3.5 font-semibold text-ink-950 transition hover:brightness-95 disabled:opacity-60">
              <Wallet className="h-5 w-5" />
              {connecting ? "Conectando…" : "Entrar con Freighter"}
            </button>
            <span className="text-sm text-white/50">Sin usuario ni contraseña: tu wallet es tu acceso.</span>
          </div>
          {hasFreighter === false && (
            <p className="mt-4 text-sm text-white/70">
              Necesitás la extensión{" "}
              <a href="https://freighter.app" target="_blank" rel="noreferrer" className="font-semibold text-lime-brand underline">Freighter</a>{" "}
              en tu navegador.
            </p>
          )}
          {error && <p className="mt-4 max-w-md rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p>}
        </div>

        {/* Tarjeta ilustrativa del flujo */}
        <div className="animate-rise rounded-3xl bg-white p-2 text-stone-900 shadow-2xl shadow-black/30 [animation-delay:120ms]">
          <div className="rounded-[20px] bg-canvas p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-stone-500">Ejemplo · 1.000 kg de avena</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">2.500 USDC</p>
              </div>
              <Badge status="funded" label="Protegido en escrow" />
            </div>
            <div className="mt-6 space-y-3">
              {HOW.map(({ icon: Icon, title, text }, i) => (
                <div key={title} className="flex gap-4 rounded-2xl bg-white p-4">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${i < 2 ? "bg-ink-950 text-lime-brand" : "bg-stone-100 text-stone-500"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{i + 1}. {title}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-stone-500">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <footer className="mx-auto w-full max-w-6xl px-6 pb-8 text-xs text-white/40">
        Pura Vida Hackathon · Track Trustless Work · Demo en Stellar Testnet (sin dinero real)
      </footer>
    </div>
  );
}

/* ───────────────────────── Alta de empresa ───────────────────────── */

function Onboarding() {
  return (
    <div className="min-h-screen">
      <header className="bg-ink-950 px-6 py-5"><div className="mx-auto max-w-5xl"><Logo light /></div></header>
      <Page>
        <PageTitle eyebrow="Primer paso" title="Contanos quién sos"
          subtitle="Cada wallet representa a una empresa con un rol. Para la demo usá una cuenta de Freighter distinta por rol." />
        <div className="grid gap-6 md:grid-cols-2">
          <ProfileForm />
          <WalletPanel />
        </div>
      </Page>
    </div>
  );
}

/* ───────────────────────── Panel ───────────────────────── */

const TURN: Record<string, { role: Role; task: string }> = {
  accepted: { role: "buyer", task: "Crear el escrow del acuerdo" },
  escrow_created: { role: "buyer", task: "Depositar los USDC en el escrow" },
  funded: { role: "supplier", task: "Entregar y registrar la entrega" },
  delivered: { role: "buyer", task: "Inspeccionar la calidad recibida" },
  approved: { role: "buyer", task: "Liberar el pago al proveedor" },
  disputed: { role: "arbiter", task: "Resolver la disputa" },
};
const IN_ESCROW = ["funded", "delivered", "approved", "disputed"];

type Lot = { id: string; current_qty: number; status: string; agreement_id: string };

function Dashboard({ role, company }: { role: Role; company: string }) {
  const { address } = useWallet();
  const [ags, setAgs] = useState<AgreementRow[] | null>(null);
  const [reqs, setReqs] = useState<RequestRow[]>([]);
  const [lots, setLots] = useState<Lot[]>([]);

  useEffect(() => {
    let cancelled = false;
    api<AgreementRow[]>(`/api/agreements?wallet=${address}`).then((r) => !cancelled && setAgs(r)).catch(() => !cancelled && setAgs([]));
    if (role === "buyer") {
      api<RequestRow[]>(`/api/requests?mine=${address}`).then((r) => !cancelled && setReqs(r)).catch(() => {});
      api<Lot[]>(`/api/lots?wallet=${address}`).then((r) => !cancelled && setLots(r)).catch(() => {});
    }
    if (role === "supplier") api<RequestRow[]>(`/api/requests`).then((r) => !cancelled && setReqs(r)).catch(() => {});
    return () => { cancelled = true; };
  }, [address, role]);

  const list = ags ?? [];
  const lotByAg = new Set(lots.map((l) => l.agreement_id));
  const todo: { href: string; title: string; detail: string; status?: string }[] = [];
  for (const a of list) {
    const t = TURN[a.status];
    if (t && t.role === role)
      todo.push({ href: `/acuerdos/${a.id}`, title: t.task, detail: `${num(a.quantity)} ${a.unit} de ${a.product} · ${usdc(a.total_amount)}`, status: a.status });
    if (role === "buyer" && ["released", "resolved"].includes(a.status) && !lotByAg.has(a.id))
      todo.push({ href: `/acuerdos/${a.id}`, title: "Ingresar el lote al inventario", detail: `${a.product} · pago liquidado`, status: a.status });
  }
  if (role === "buyer")
    for (const r of reqs)
      if (r.status === "open" && (r.offers?.[0]?.count ?? 0) > 0)
        todo.push({ href: `/solicitudes/${r.id}`, title: "Revisar ofertas y elegir proveedor", detail: `${r.product} · ${r.offers?.[0]?.count} oferta(s)` });
  if (role === "supplier" && reqs.length > 0)
    todo.push({ href: "/solicitudes", title: "Ofertar a empresas que buscan proveedor", detail: `${reqs.length} solicitud(es) abierta(s)` });

  const protectedSum = list.filter((a) => IN_ESCROW.includes(a.status)).reduce((s, a) => s + Number(a.total_amount), 0);
  const settled = list.filter((a) => ["released", "resolved"].includes(a.status)).reduce((s, a) => s + Number(a.total_amount), 0);
  const active = list.filter((a) => !["released", "resolved"].includes(a.status)).length;

  return (
    <Page wide>
      <PageTitle eyebrow={ROLE_LABEL[role]} title={`Hola, ${company}`}
        subtitle={{
          buyer: "Comprá con el pago protegido: liberás el dinero solo cuando la calidad cumple.",
          supplier: "Ofertá con cobro garantizado: el dinero ya está depositado antes de que entregues.",
          arbiter: "Resolvés las disputas de calidad de forma neutral y el reparto queda registrado en Stellar.",
        }[role]}
        actions={role === "buyer" ? (
          <Link href="/solicitudes" className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            Nueva compra <ArrowRight className="h-4 w-4" />
          </Link>
        ) : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="Protegido en escrow" value={num(protectedSum)} hint="USDC bloqueados según las reglas" />
        <Stat label={role === "supplier" ? "Cobrado" : "Liquidado"} value={num(settled)} hint="USDC" />
        <Stat label="Acuerdos en curso" value={active} hint={`${list.length} en total`} />
        {role === "buyer"
          ? <Stat label="Lotes en inventario" value={lots.filter((l) => l.status === "active").length} hint="activos" />
          : <Stat label={role === "supplier" ? "Oportunidades" : "Disputas abiertas"} value={role === "supplier" ? reqs.length : list.filter((a) => a.status === "disputed").length} />}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionTitle>Tu próximo paso</SectionTitle>
          {ags === null ? (
            <Card><p className="text-sm text-stone-500">Cargando…</p></Card>
          ) : todo.length === 0 ? (
            <Card className="flex items-center gap-4">
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold text-ink-950">Estás al día</p>
                <p className="text-sm text-stone-500">
                  {role === "buyer" ? "Publicá una nueva compra cuando lo necesites." : "No hay nada esperando tu acción."}
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {todo.map((t, i) => (
                <Link key={i} href={t.href}
                  className="group flex items-center gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 transition hover:border-emerald-500 hover:shadow-md">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${i === 0 ? "bg-lime-brand text-ink-950" : "bg-stone-100 text-stone-500"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-950">{t.title}</p>
                    <p className="truncate text-sm text-stone-500">{t.detail}</p>
                  </div>
                  {t.status && <span className="hidden sm:block"><Badge status={t.status} /></span>}
                  <ArrowRight className="h-5 w-5 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                </Link>
              ))}
            </div>
          )}

          {list.length > 0 && (
            <div className="mt-8">
              <SectionTitle aside={<Link href="/acuerdos" className="text-sm font-medium text-emerald-700 hover:underline">Ver todos</Link>}>
                Acuerdos recientes
              </SectionTitle>
              <Card className="p-0">
                {list.slice(0, 4).map((a) => (
                  <Link key={a.id} href={`/acuerdos/${a.id}`} className="flex items-center justify-between gap-4 border-b border-stone-100 px-5 py-4 last:border-0 hover:bg-stone-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-950">{a.product}</p>
                      <p className="text-xs text-stone-500">{role === "supplier" ? a.buyer_name : a.supplier_name} · {usdc(a.total_amount)}</p>
                    </div>
                    <Badge status={a.status} />
                  </Link>
                ))}
              </Card>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <SectionTitle>Mi wallet</SectionTitle>
            <WalletPanel />
          </div>
          {role === "buyer" && lots.length > 0 && (
            <Link href="/inventario" className="flex items-center gap-4 rounded-2xl bg-ink-950 p-5 text-white">
              <Boxes className="h-8 w-8 text-lime-brand" />
              <div className="flex-1">
                <p className="font-semibold">Inventario trazable</p>
                <p className="text-sm text-white/60">{lots.length} lote(s) con pasaporte QR</p>
              </div>
              <ArrowRight className="h-5 w-5 text-white/50" />
            </Link>
          )}
          <details className="rounded-2xl border border-stone-200/80 bg-white p-5 text-sm">
            <summary className="cursor-pointer font-medium text-stone-700">Datos de mi empresa</summary>
            <div className="mt-4"><ProfileForm embedded /></div>
          </details>
        </div>
      </div>
    </Page>
  );
}
