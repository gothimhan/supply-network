"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Card, Empty, ErrorBox, PageTitle } from "@/components/ui";
import { api, fecha, num, usdc, type AgreementRow } from "@/lib/api";

export default function AcuerdosPage() {
  return (
    <RequireProfile>
      <Acuerdos />
    </RequireProfile>
  );
}

function Acuerdos() {
  const { address } = useWallet();
  const [rows, setRows] = useState<AgreementRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<AgreementRow[]>(`/api/agreements?wallet=${address}`)
      .then((r) => !cancelled && setRows(r))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => {
      cancelled = true;
    };
  }, [address]);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <PageTitle
        title="Acuerdos"
        subtitle="Operaciones formalizadas entre comprador y proveedor, con pago protegido por escrow."
      />
      <ErrorBox msg={err} />
      {!rows ? (
        <p className="text-sm text-slate-500">Cargando…</p>
      ) : rows.length === 0 ? (
        <Empty>Todavía no participás en ningún acuerdo.</Empty>
      ) : (
        <div className="space-y-3">
          {rows.map((a) => (
            <Link key={a.id} href={`/acuerdos/${a.id}`} className="block">
              <Card className="transition hover:border-emerald-400">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {num(a.quantity)} {a.unit} · {a.product}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {a.buyer_name} ⇄ {a.supplier_name} · {usdc(a.total_amount)} · PNCT{" "}
                      {num(a.pnct_max_pct)}% · {fecha(a.created_at)}
                    </p>
                  </div>
                  <Badge status={a.status} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
