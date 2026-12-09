"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Fingerprint } from "lucide-react";
import { EscrowPanel, type Inspection, type Tx } from "@/components/EscrowPanel";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Card, ErrorBox, Loading, Page, PageTitle, Row } from "@/components/ui";
import { api, fecha, num, usdc, type AgreementRow } from "@/lib/api";

type Detail = {
  agreement: AgreementRow;
  inspections: Inspection[];
  txs: Tx[];
  lot: { id: string; public_code: string } | null;
};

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

  const load = useCallback(async () => {
    try {
      setD(await api<Detail>(`/api/agreements/${id}?wallet=${address}`));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [id, address]);

  if (!d) return <Page>{err ? <ErrorBox msg={err} /> : <Loading />}</Page>;

  const a = d.agreement;
  return (
    <Page wide>
      <Link href="/acuerdos" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-ink-950">
        <ArrowLeft className="h-4 w-4" /> Acuerdos
      </Link>
      <div className="mt-4">
        <PageTitle
          eyebrow={`${a.buyer_name} compra a ${a.supplier_name}`}
          title={`${num(a.quantity)} ${a.unit} de ${a.product}`}
          actions={<Badge status={a.status} />}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <EscrowPanel a={a} inspections={d.inspections} txs={d.txs} lot={d.lot} reload={load} />

        <div className="space-y-6">
          <Card>
            <h2 className="mb-2 font-semibold text-ink-950">Lo que se pactó</h2>
            <Row label="Monto total">{usdc(a.total_amount)}</Row>
            <Row label="Precio por unidad">{usdc(a.unit_price)}</Row>
            <Row label="Cantidad">{num(a.quantity)} {a.unit}</Row>
            <Row label="Defectos tolerados">hasta {num(a.pnct_max_pct)}%</Row>
            <Row label="Calidad exigida">{a.quality_spec || "—"}</Row>
            <Row label="Entrega">{a.delivery_terms || "—"}</Row>
            <Row label="Fecha límite">{fecha(a.delivery_deadline)}</Row>
          </Card>

          <Card>
            <h2 className="mb-2 font-semibold text-ink-950">Partes</h2>
            <Row label="Comprador">{a.buyer_name}</Row>
            <Row label="Proveedor">{a.supplier_name}</Row>
            <Row label="Árbitro (si hay desacuerdo)">{a.arbiter_name || "—"}</Row>
            <Row label="Firmado">{fecha(a.buyer_accepted_at)}</Row>
            <div className={`mt-4 flex gap-3 rounded-xl p-3 ${a.terms_hash_valid ? "bg-emerald-50" : "bg-rose-50"}`}>
              <Fingerprint className={`h-5 w-5 shrink-0 ${a.terms_hash_valid ? "text-emerald-700" : "text-rose-700"}`} />
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${a.terms_hash_valid ? "text-emerald-800" : "text-rose-800"}`}>
                  {a.terms_hash_valid ? "Condiciones intactas" : "¡Las condiciones fueron alteradas!"}
                </p>
                <p className="mt-0.5 text-xs text-stone-600">
                  Cada acuerdo tiene una huella digital única. Si alguien cambiara una sola condición, la huella dejaría de coincidir.
                </p>
                <details className="mt-1 text-xs text-stone-500">
                  <summary className="cursor-pointer">Ver huella</summary>
                  <p className="mt-1 break-all font-mono">{a.terms_hash}</p>
                </details>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
