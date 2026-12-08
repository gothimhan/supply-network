"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Card, ErrorBox, PageTitle, Row } from "@/components/ui";
import { api, fecha, num, usdc, type AgreementRow } from "@/lib/api";
import { expertTx, shortAddress } from "@/lib/stellar";

type Tx = { id: string; kind: string; tx_hash: string; created_at: string };
type Detail = { agreement: AgreementRow; inspections: unknown[]; txs: Tx[] };

export default function AcuerdoPage() {
  return (
    <RequireProfile>
      <Acuerdo />
    </RequireProfile>
  );
}

function Acuerdo() {
  const { id } = useParams<{ id: string }>();
  const { address } = useWallet();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<Detail>(`/api/agreements/${id}?wallet=${address}`)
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

  const a = d.agreement;
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Link href="/acuerdos" className="text-sm text-emerald-700 hover:underline">
        ← Acuerdos
      </Link>
      <div className="mt-3 flex items-start justify-between gap-4">
        <PageTitle
          title={`Acuerdo: ${num(a.quantity)} ${a.unit} · ${a.product}`}
          subtitle={`${a.buyer_name} compra a ${a.supplier_name}`}
        />
        <Badge status={a.status} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold text-slate-900">Condiciones pactadas</h2>
          <Row label="Monto total">{usdc(a.total_amount)}</Row>
          <Row label="Precio unitario">{usdc(a.unit_price)}</Row>
          <Row label="Cantidad">{num(a.quantity)} {a.unit}</Row>
          <Row label="PNCT (no conforme tolerado)">{num(a.pnct_max_pct)}%</Row>
          <Row label="Especificación de calidad">{a.quality_spec || "—"}</Row>
          <Row label="Condiciones de entrega">{a.delivery_terms || "—"}</Row>
          <Row label="Fecha límite">{fecha(a.delivery_deadline)}</Row>
        </Card>

        <Card>
          <h2 className="mb-2 font-semibold text-slate-900">Partes y aceptación</h2>
          <Row label="Comprador">{a.buyer_name} <span className="font-mono text-xs text-slate-400">{shortAddress(a.buyer_wallet)}</span></Row>
          <Row label="Proveedor">{a.supplier_name} <span className="font-mono text-xs text-slate-400">{shortAddress(a.supplier_wallet)}</span></Row>
          <Row label="Árbitro">{a.arbiter_name || "—"}</Row>
          <Row label="Aceptó el proveedor">{fecha(a.supplier_accepted_at)}</Row>
          <Row label="Aceptó el comprador">{fecha(a.buyer_accepted_at)}</Row>
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-600">
              Huella digital de las condiciones (SHA-256){" "}
              {a.terms_hash_valid ? (
                <span className="text-emerald-700">· íntegra ✓</span>
              ) : (
                <span className="text-red-700">· no coincide ✗</span>
              )}
            </p>
            <p className="mt-1 break-all font-mono text-xs text-slate-500">{a.terms_hash}</p>
            <p className="mt-2 text-xs text-slate-500">
              Si alguien modificara una sola condición, esta huella dejaría de coincidir. Se
              vincula al escrow en Stellar al crearlo.
            </p>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-semibold text-slate-900">Pago protegido (escrow en Stellar)</h2>
        <p className="mt-2 text-sm text-slate-500">
          Próxima etapa: el comprador crea el escrow en Trustless Work y deposita{" "}
          {usdc(a.total_amount)}. El pago se libera cuando la inspección cumple el PNCT.
        </p>
        {d.txs.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm">
            {d.txs.map((t) => (
              <li key={t.id}>
                {t.kind}:{" "}
                <a href={expertTx(t.tx_hash)} target="_blank" rel="noreferrer"
                  className="font-mono text-emerald-700 hover:underline">
                  {t.tx_hash.slice(0, 12)}… ↗
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
