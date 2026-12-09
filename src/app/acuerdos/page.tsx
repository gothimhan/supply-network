"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Card, Empty, ErrorBox, Loading, Page, PageTitle } from "@/components/ui";
import { ArrowRight, FileSignature } from "lucide-react";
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
    <Page wide>
      <PageTitle
        eyebrow="Acuerdos"
        title="Operaciones en curso"
        subtitle="Cada acuerdo tiene su pago en garantía: el dinero se libera solo si la calidad cumple."
      />
      <ErrorBox msg={err} />
      {!rows ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty icon={<FileSignature className="h-5 w-5" />}>Todavía no participás en ningún acuerdo.</Empty>
      ) : (
        <Card className="p-0">
          {rows.map((a) => (
            <Link key={a.id} href={`/acuerdos/${a.id}`}
              className="group flex items-center gap-4 border-b border-zinc-100 px-5 py-4 last:border-0 hover:bg-zinc-50">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink-950">{num(a.quantity)} {a.unit} de {a.product}</p>
                <p className="mt-0.5 truncate text-sm text-zinc-500">
                  {a.buyer_name} → {a.supplier_name} · {fecha(a.created_at)}
                </p>
              </div>
              <span className="hidden text-right text-sm font-semibold text-ink-950 sm:block">{usdc(a.total_amount)}</span>
              <Badge status={a.status} />
              <ArrowRight className="h-4 w-4 text-zinc-300 group-hover:text-accent" />
            </Link>
          ))}
        </Card>
      )}
    </Page>
  );
}
