import type { ReactNode } from "react";
import { STATUS_LABEL } from "@/lib/api";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none";

export function Button({
  children,
  onClick,
  disabled,
  type = "button",
  variant = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  variant?: "primary" | "dark" | "ghost" | "danger";
}) {
  const styles = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700",
    dark: "bg-slate-900 text-white hover:bg-slate-800",
    ghost: "border border-slate-300 text-slate-700 hover:bg-slate-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${styles}`}
    >
      {children}
    </button>
  );
}

export function Badge({ status }: { status: string }) {
  const color =
    {
      open: "bg-sky-100 text-sky-800",
      submitted: "bg-sky-100 text-sky-800",
      accepted: "bg-emerald-100 text-emerald-800",
      awarded: "bg-emerald-100 text-emerald-800",
      released: "bg-emerald-100 text-emerald-800",
      approved: "bg-emerald-100 text-emerald-800",
      resolved: "bg-emerald-100 text-emerald-800",
      rejected: "bg-slate-100 text-slate-500",
      closed: "bg-slate-100 text-slate-500",
      disputed: "bg-red-100 text-red-800",
    }[status] ?? "bg-amber-100 text-amber-800";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function ErrorBox({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{msg}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-900">{children}</span>
    </div>
  );
}
