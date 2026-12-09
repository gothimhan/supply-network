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
  Mail,
  QrCode,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/Logo";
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

/* ───────────────────────── Landing ───────────────────────── */

const HOW = [
  { icon: FileSignature, title: "Acuerdan.", text: "Precio, cantidad y cuántos defectos se toleran. El acuerdo queda sellado contra cambios." },
  { icon: Lock, title: "El pago queda en garantía.", text: "El comprador deposita dólares digitales. Nadie puede moverlos fuera de lo pactado." },
  { icon: ClipboardCheck, title: "Se controla la calidad.", text: "Si cumple, el proveedor cobra en segundos. Si no, decide un árbitro neutral." },
  { icon: QrCode, title: "El lote queda trazable.", text: "La mercadería entra al inventario con un pasaporte público, verificable por QR." },
];

function EntryButtons() {
  const { connect, connectEmbedded, connecting, embeddedAvailable, hasFreighter, error } = useWallet();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {embeddedAvailable && (
          <button onClick={connectEmbedded} disabled={connecting}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3.5 text-[15px] font-medium text-white transition hover:bg-accent-strong disabled:opacity-60">
            <Mail className="h-[18px] w-[18px]" />
            {connecting ? "Abriendo…" : "Entrar con email o Google"}
          </button>
        )}
        <button onClick={connect} disabled={connecting}
          className={`inline-flex items-center gap-2 rounded-lg px-5 py-3.5 text-[15px] font-medium transition disabled:opacity-60 ${
            embeddedAvailable ? "border border-white/20 text-white hover:bg-white/5" : "bg-accent text-white hover:bg-accent-strong"}`}>
          <Wallet className="h-[18px] w-[18px]" />
          Usar mi billetera Freighter
        </button>
      </div>
      <p className="mt-4 text-sm text-white/45">
        {embeddedAvailable
          ? "Sin contraseñas ni extensiones: con tu email te creamos una billetera segura."
          : "Tu billetera es tu llave de acceso: sin usuario ni contraseña."}
      </p>
      {hasFreighter === false && !embeddedAvailable && (
        <p className="mt-3 text-sm text-white/70">
          Necesitás la extensión <a href="https://freighter.app" target="_blank" rel="noreferrer" className="text-accent-soft underline">Freighter</a>.
        </p>
      )}
      {error && <p className="mt-4 max-w-md rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-ink-950 text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Logo light />
        <span className="text-sm text-white/50">Modo demo · sin dinero real</span>
      </header>

      <section className="bg-grid">
        <div className="mx-auto grid w-full max-w-6xl gap-16 px-6 pb-24 pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-24">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-white/50">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Compras entre empresas
            </p>
            <h1 className="mt-6 text-[44px] font-normal leading-[1.02] tracking-[-0.045em] sm:text-[72px]">
              Pagá cuando la calidad cumple.{" "}
              <span className="text-white/40">Ni un día antes.</span>
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-white/60">
              Supply Network protege el dinero de cada compra: el comprador no paga a ciegas
              y el proveedor no entrega sin garantía de cobro.
            </p>
            <div className="mt-10"><EntryButtons /></div>
          </div>

          <div className="animate-rise self-end [animation-delay:120ms]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-white/40">Compra · 1.000 kg de avena</p>
                  <p className="mt-2 text-[44px] font-normal leading-none tracking-[-0.04em]">2.500<span className="text-white/40"> USD</span></p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent-soft">
                  <Lock className="h-3.5 w-3.5" /> En garantía
                </span>
              </div>
              <div className="mt-8 space-y-0 border-t border-white/10">
                {[
                  ["Defectos encontrados", "1,5 %"],
                  ["Tolerancia pactada", "2 %"],
                  ["Resultado", "Cumple ✓"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-white/10 py-3.5 text-sm">
                    <span className="text-white/50">{k}</span><span>{v}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between rounded-xl bg-accent px-5 py-4">
                <span className="font-medium">Pago liberado al proveedor</span>
                <span className="text-sm text-white/80">en 5 segundos</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10">
        <div className="mx-auto grid max-w-6xl md:grid-cols-4">
          {HOW.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="border-b border-white/10 px-6 py-10 md:border-b-0 md:border-r md:last:border-r-0">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-accent-soft" />
                <span className="font-mono text-xs text-white/30">0{i + 1}</span>
              </div>
              <p className="mt-8 text-[17px] leading-snug">
                {title} <span className="text-white/45">{text}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8 text-xs text-white/35">
        <span>Pago en garantía con Trustless Work · Registro público en Stellar</span>
        <span>Pura Vida Hackathon 2026</span>
      </footer>
    </div>
  );
}

/* ───────────────────────── Company onboarding ───────────────────────── */

function Onboarding() {
  const { embeddedEmail, disconnect } = useWallet();
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Logo />
          <button onClick={disconnect} className="text-sm text-zinc-500 hover:text-ink-950">Salir</button>
        </div>
      </header>
      <Page>
        <PageTitle eyebrow="Primer paso" title="Contanos quién sos."
          subtitle="Elegí el rol de tu empresa y dejá tu cuenta lista para operar." />
        {embeddedEmail && <p className="-mt-4 mb-6 text-sm text-zinc-500">Entraste como {embeddedEmail}</p>}
        <div className="grid gap-6 md:grid-cols-2">
          <ProfileForm />
          <WalletPanel />
        </div>
      </Page>
    </div>
  );
}

/* ───────────────────────── Dashboard ───────────────────────── */

const TURN: Record<string, { role: Role; task: string }> = {
  accepted: { role: "buyer", task: "Preparar el pago en garantía" },
  escrow_created: { role: "buyer", task: "Depositar el pago" },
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
      <PageTitle eyebrow={ROLE_LABEL[role]} title={`Hola, ${company}.`}
        subtitle={{
          buyer: "Tu dinero se libera solo cuando la calidad cumple.",
          supplier: "Entregá con el cobro ya garantizado.",
          arbiter: "Resolvés desacuerdos de calidad de forma neutral.",
        }[role]}
        actions={role === "buyer" ? (
          <Link href="/solicitudes" className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-strong">
            Nueva compra <ArrowRight className="h-4 w-4" />
          </Link>
        ) : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="dark" label="En garantía" value={num(protectedSum)} hint="USD retenidos hasta aprobar la calidad" />
        <Stat label={role === "supplier" ? "Cobrado" : "Liquidado"} value={num(settled)} hint="USD" />
        <Stat label="Acuerdos en curso" value={active} hint={`${list.length} en total`} />
        {role === "buyer"
          ? <Stat label="Lotes en inventario" value={lots.filter((l) => l.status === "active").length} hint="activos" />
          : <Stat label={role === "supplier" ? "Oportunidades" : "Disputas abiertas"} value={role === "supplier" ? reqs.length : list.filter((a) => a.status === "disputed").length} />}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionTitle>Tu próximo paso</SectionTitle>
          {ags === null ? (
            <Card><p className="text-sm text-zinc-500">Cargando…</p></Card>
          ) : todo.length === 0 ? (
            <Card className="flex items-center gap-4">
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold text-ink-950">Estás al día</p>
                <p className="text-sm text-zinc-500">
                  {role === "buyer" ? "Publicá una nueva compra cuando lo necesites." : "No hay nada esperando tu acción."}
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {todo.map((t, i) => (
                <Link key={i} href={t.href}
                  className="group flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 transition hover:border-accent hover:shadow-md">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${i === 0 ? "bg-accent text-white" : "bg-zinc-100 text-zinc-500"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-950">{t.title}</p>
                    <p className="truncate text-sm text-zinc-500">{t.detail}</p>
                  </div>
                  {t.status && <span className="hidden sm:block"><Badge status={t.status} /></span>}
                  <ArrowRight className="h-5 w-5 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              ))}
            </div>
          )}

          {list.length > 0 && (
            <div className="mt-8">
              <SectionTitle aside={<Link href="/acuerdos" className="text-sm font-medium text-accent hover:underline">Ver todos</Link>}>
                Acuerdos recientes
              </SectionTitle>
              <Card className="p-0">
                {list.slice(0, 4).map((a) => (
                  <Link key={a.id} href={`/acuerdos/${a.id}`} className="flex items-center justify-between gap-4 border-b border-zinc-100 px-5 py-4 last:border-0 hover:bg-zinc-50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-950">{a.product}</p>
                      <p className="text-xs text-zinc-500">{role === "supplier" ? a.buyer_name : a.supplier_name} · {usdc(a.total_amount)}</p>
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
            <SectionTitle>Mi cuenta</SectionTitle>
            <WalletPanel />
          </div>
          {role === "buyer" && lots.length > 0 && (
            <Link href="/inventario" className="flex items-center gap-4 rounded-2xl bg-ink-950 p-5 text-white">
              <Boxes className="h-8 w-8 text-accent-soft" />
              <div className="flex-1">
                <p className="font-semibold">Inventario trazable</p>
                <p className="text-sm text-white/60">{lots.length} lote(s) con pasaporte QR</p>
              </div>
              <ArrowRight className="h-5 w-5 text-white/50" />
            </Link>
          )}
          <details className="rounded-2xl border border-zinc-200/80 bg-white p-5 text-sm">
            <summary className="cursor-pointer font-medium text-zinc-700">Datos de mi empresa</summary>
            <div className="mt-4"><ProfileForm embedded /></div>
          </details>
        </div>
      </div>
    </Page>
  );
}
