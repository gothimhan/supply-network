"use client";

import { useState } from "react";
import { ROLE_LABEL, useWallet, type Role } from "./WalletProvider";

export function ProfileForm() {
  const { profile, saveProfile, error } = useWallet();
  const [saving, setSaving] = useState(false);
  const [role, setRole] = useState<Role>(profile?.role ?? "buyer");
  const [company, setCompany] = useState(profile?.company ?? "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Mi empresa</h2>
      <p className="mt-1 text-sm text-slate-500">
        Esta wallet representa a una empresa. Elegí su rol en la plataforma.
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!company.trim()) return;
          setSaving(true);
          await saveProfile({ role, company: company.trim() });
          setSaving(false);
        }}
      >
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setRole(r)}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                role === r
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Nombre de la empresa (ej. Alimentos del Valle S.A.)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
        />
        <button
          type="submit"
          disabled={!company.trim() || saving}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          {saving ? "Guardando…" : profile ? "Actualizar" : "Guardar"}
        </button>
        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
      </form>
    </section>
  );
}
