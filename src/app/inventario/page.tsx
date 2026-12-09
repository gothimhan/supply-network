"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Boxes } from "lucide-react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Card, Empty, ErrorBox, Loading, Page, PageTitle, Stat } from "@/components/ui";
import { api, fecha, num } from "@/lib/api";

export type LotRow = {
  id: string;
  public_code: string;
  agreement_id: string;
  product: string;
  unit: string;
  accepted_qty: number;
  current_qty: number;
  status: "active" | "closed";
  seal_tx: string | null;
  supplier_name?: string;
  created_at: string;
};

export default function InventarioPage() {
  return (
    <RequireProfile roles={["buyer"]}>
      <Inventario />
    </RequireProfile>
  );
}

function Inventario() {
  const { address } = useWallet();
  const [rows, setRows] = useState<LotRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<LotRow[]>(`/api/lots?wallet=${address}`)
      .then((r) => !cancelled && setRows(r))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => { cancelled = true; };
  }, [address]);

  const active = (rows ?? []).filter((l) => l.status === "active");
  return (
    <Page wide>
      <PageTitle eyebrow="Inventario" title="Lotes recibidos"
        subtitle="Cada lote nace de una compra con calidad aprobada. Registrá salidas y mermas, y compartí su pasaporte por QR." />
      <ErrorBox msg={err} />
      {!rows ? <Loading /> : rows.length === 0 ? (
        <Empty icon={<Boxes className="h-5 w-5" />}>
          Todavía no tenés lotes. Aparecen cuando una compra termina y la ingresás al inventario.
        </Empty>
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            <Stat tone="dark" label="Lotes activos" value={active.length} />
            <Stat label="Sellados públicamente" value={rows.filter((l) => l.seal_tx).length} hint={`de ${rows.length}`} />
            <Stat label="Lotes cerrados" value={rows.filter((l) => l.status === "closed").length} />
          </div>
          <Card className="overflow-hidden p-0">
            <div className="hidden grid-cols-[1fr_2fr_1.2fr_1fr_auto] gap-4 border-b border-stone-100 bg-stone-50 px-5 py-3 text-xs font-medium uppercase tracking-wider text-stone-500 md:grid">
              <span>Código</span><span>Producto</span><span>Stock</span><span>Estado</span><span />
            </div>
            {rows.map((l) => {
              const pct = Number(l.accepted_qty) > 0 ? (Number(l.current_qty) / Number(l.accepted_qty)) * 100 : 0;
              return (
                <Link key={l.id} href={`/inventario/${l.id}`}
                  className="grid items-center gap-2 border-b border-stone-100 px-5 py-4 last:border-0 hover:bg-stone-50 md:grid-cols-[1fr_2fr_1.2fr_1fr_auto] md:gap-4">
                  <span className="font-mono text-sm font-semibold text-ink-950">{l.public_code}</span>
                  <span>
                    <span className="block text-sm font-medium text-ink-950">{l.product}</span>
                    <span className="text-xs text-stone-500">{l.supplier_name} · {fecha(l.created_at)}</span>
                  </span>
                  <span>
                    <span className="text-sm font-medium">{num(l.current_qty)} / {num(l.accepted_qty)} {l.unit}</span>
                    <span className="mt-1.5 block h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-stone-100">
                      <span className="block h-full rounded-full bg-emerald-600" style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                  <span><Badge status={l.status} label={l.status === "active" ? "Activo" : "Cerrado"} /></span>
                  <ArrowRight className="hidden h-4 w-4 text-stone-300 md:block" />
                </Link>
              );
            })}
          </Card>
        </>
      )}
    </Page>
  );
}
