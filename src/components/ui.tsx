import type { ReactNode } from "react";
import { STATUS_LABEL } from "@/lib/api";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-stone-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,16,0.04)] ${className}`}>
      {children}
    </section>
  );
}

/** Contenedor estándar de cada pantalla interna. */
export function Page({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto w-full ${wide ? "max-w-6xl" : "max-w-5xl"} flex-1 animate-rise px-5 py-8 md:px-10 md:py-10`}>
      {children}
    </main>
  );
}

export function PageTitle({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">{eyebrow}</p>
        )}
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-ink-950">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-500">{children}</h2>
      {aside}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-600/10 disabled:bg-stone-50 disabled:text-stone-500";

export function Button({
  children,
  onClick,
  disabled,
  type = "button",
  variant = "primary",
  size = "md",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  variant?: "primary" | "dark" | "ghost" | "danger";
  size?: "md" | "lg";
  className?: string;
}) {
  const styles = {
    primary: "bg-emerald-600 text-white shadow-sm shadow-emerald-900/10 hover:bg-emerald-700",
    dark: "bg-ink-950 text-white hover:bg-ink-800",
    ghost: "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  }[variant];
  const sizes = { md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" }[size];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${sizes} ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

const BADGE: Record<string, string> = {
  open: "bg-sky-50 text-sky-700 ring-sky-600/20",
  submitted: "bg-sky-50 text-sky-700 ring-sky-600/20",
  accepted: "bg-violet-50 text-violet-700 ring-violet-600/20",
  escrow_created: "bg-amber-50 text-amber-700 ring-amber-600/20",
  funded: "bg-teal-50 text-teal-700 ring-teal-600/20",
  delivered: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  awarded: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  released: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-stone-100 text-stone-500 ring-stone-500/20",
  closed: "bg-stone-100 text-stone-500 ring-stone-500/20",
  disputed: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export function Badge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${BADGE[status] ?? "bg-amber-50 text-amber-700 ring-amber-600/20"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label ?? STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function ErrorBox({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
      {msg}
    </p>
  );
}

export function Empty({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/50 p-10 text-center text-sm text-stone-500">
      {icon && <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-stone-100 text-stone-400">{icon}</div>}
      {children}
    </div>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-100 py-2.5 text-sm last:border-0">
      <span className="text-stone-500">{label}</span>
      <span className="text-right font-medium text-stone-900">{children}</span>
    </div>
  );
}

/** Indicador numérico grande. */
export function Stat({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className={`rounded-2xl p-5 ${dark ? "bg-ink-950 text-white" : "border border-stone-200/80 bg-white"}`}>
      <p className={`text-xs font-medium uppercase tracking-wider ${dark ? "text-white/50" : "text-stone-500"}`}>{label}</p>
      <p className={`mt-2 text-[28px] font-semibold leading-none tracking-tight ${dark ? "text-lime-brand" : "text-ink-950"}`}>{value}</p>
      {hint && <p className={`mt-2 text-xs ${dark ? "text-white/50" : "text-stone-500"}`}>{hint}</p>}
    </div>
  );
}

export function Loading({ children = "Cargando…" }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm text-stone-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-600" />
      {children}
    </div>
  );
}
