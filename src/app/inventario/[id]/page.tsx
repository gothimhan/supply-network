"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, ExternalLink, Stamp } from "lucide-react";
import { RequireProfile } from "@/components/RequireProfile";
import { useWallet } from "@/components/WalletProvider";
import { Badge, Button, Card, ErrorBox, Field, inputCls, Loading, Page, PageTitle, Stat } from "@/components/ui";
import { api, fecha, num } from "@/lib/api";
import { expertTx } from "@/lib/stellar";
import type { LotRow } from "../page";

type Movement = { id: string; type: string; qty: number; reason: string; created_at: string };
type Detail = { lot: LotRow & { seal_hash: string | null }; movements: Movement[]; passport_hash: string; sealed_current: boolean };

export const MOVE_LABEL: Record<string, string> = {
  in: "Ingreso",
  out: "Salida / consumo",
  shrinkage: "Merma",
  loss: "Pérdida",
  close: "Cierre del lote",
};
const MOVE_COLOR: Record<string, string> = {
  in: "bg-emerald-600",
  out: "bg-sky-500",
  shrinkage: "bg-amber-500",
  loss: "bg-rose-500",
  close: "bg-stone-400",
};

export default function LotePage() {
  return (
    <RequireProfile roles={["buyer"]}>
      <Lote />
    </RequireProfile>
  );
}

function Lote() {
  const { id } = useParams<{ id: string }>();
  const { address, sign } = useWallet();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [type, setType] = useState("out");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setD(await api<Detail>(`/api/lots/${id}?wallet=${address}`));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [id, address]);

  useEffect(() => {
    let cancelled = false;
    api<Detail>(`/api/lots/${id}?wallet=${address}`)
      .then((r) => {
        if (cancelled) return;
        setD(r);
        return QRCode.toDataURL(`${window.location.origin}/lote/${r.lot.public_code}`, {
          margin: 1, width: 360, color: { dark: "#08201b", light: "#ffffff" },
        });
      })
      .then((url) => !cancelled && url && setQr(url))
      .catch((e: Error) => !cancelled && setErr(e.message));
    return () => { cancelled = true; };
  }, [id, address]);

  if (!d) return <Page>{err ? <ErrorBox msg={err} /> : <Loading />}</Page>;
  const { lot, movements } = d;
  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/lote/${lot.public_code}` : "";

  const move = async () => {
    setErr(null);
    setBusy("move");
    try {
      await api(`/api/lots/${id}`, { body: { wallet: address, type, qty, reason } });
      setQty(""); setReason("");
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const seal = async () => {
    setErr(null);
    setBusy("Preparando el sello");
    try {
      const built = await api<{ unsignedTransaction: string }>(`/api/lots/${id}/seal`, { body: { wallet: address } });
      setBusy("Confirmá en tu wallet");
      const signedXdr = await sign(built.unsignedTransaction);
      setBusy("Registrando en Stellar");
      await api(`/api/lots/${id}/seal`, { body: { wallet: address, signedXdr } });
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const used = Number(lot.accepted_qty) - Number(lot.current_qty);
  return (
    <Page wide>
      <Link href="/inventario" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-ink-950">
        <ArrowLeft className="h-4 w-4" /> Inventario
      </Link>
      <div className="mt-4">
        <PageTitle eyebrow={`Lote ${lot.public_code}`} title={lot.product}
          subtitle={`Proveedor: ${lot.supplier_name ?? "—"} · ingresó el ${fecha(lot.created_at)}`}
          actions={<Badge status={lot.status} label={lot.status === "active" ? "Activo" : "Cerrado"} />} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat tone="dark" label="Stock actual" value={num(lot.current_qty)} hint={lot.unit} />
            <Stat label="Aceptado" value={num(lot.accepted_qty)} hint="tras el control de calidad" />
            <Stat label="Usado o perdido" value={num(used)} hint={lot.unit} />
          </div>

          {lot.status === "active" && (
            <Card>
              <h2 className="font-semibold text-ink-950">Registrar movimiento</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {(["out", "shrinkage", "loss", "close"] as const).map((t) => (
                  <button key={t} onClick={() => setType(t)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${type === t ? "bg-ink-950 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"}`}>
                    {MOVE_LABEL[t]}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr]">
                {type !== "close" && (
                  <Field label={`Cantidad (${lot.unit})`}>
                    <input className={inputCls} type="number" min="0" value={qty} onChange={(e) => setQty(e.target.value)} />
                  </Field>
                )}
                <Field label="Motivo">
                  <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}
                    placeholder={type === "shrinkage" ? "Ej. humedad en almacenamiento" : type === "close" ? "Ej. lote consumido" : "Ej. orden de producción 104"} />
                </Field>
              </div>
              <div className="mt-4">
                <Button onClick={move} disabled={busy !== null || (type !== "close" && !qty)} variant={type === "close" ? "dark" : "primary"}>
                  {type === "close" ? "Cerrar el lote" : `Registrar ${MOVE_LABEL[type].toLowerCase()}`}
                </Button>
              </div>
            </Card>
          )}

          <Card>
            <h2 className="mb-4 font-semibold text-ink-950">Historial</h2>
            <ol className="relative space-y-5 border-l border-stone-200 pl-6">
              {movements.map((m) => (
                <li key={m.id} className="relative">
                  <span className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${MOVE_COLOR[m.type] ?? "bg-stone-400"}`} />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink-950">{MOVE_LABEL[m.type] ?? m.type}</p>
                    <p className="text-xs text-stone-500">{new Date(m.created_at).toLocaleString("es-CR")}</p>
                  </div>
                  <p className="text-sm text-stone-600">
                    {m.type === "in" ? "+" : "−"}{num(m.qty)} {lot.unit}{m.reason ? ` · ${m.reason}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="text-center">
            <h2 className="font-semibold text-ink-950">Pasaporte del lote</h2>
            <p className="mt-1 text-sm text-stone-500">Escanealo para ver el origen y la calidad. No muestra precios.</p>
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR del lote ${lot.public_code}`} className="mx-auto mt-4 w-52 rounded-xl border border-stone-200" />
            ) : <div className="mx-auto mt-4 h-52 w-52 animate-pulse rounded-xl bg-stone-100" />}
            <p className="mt-3 font-mono text-sm font-semibold">{lot.public_code}</p>
            <a href={publicUrl} target="_blank" rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:underline">
              Abrir página pública <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Card>

          <Card>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-950 text-lime-brand"><Stamp className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold text-ink-950">Sello público</h2>
                <p className="mt-1 text-sm text-stone-500">
                  Registra en Stellar una huella del pasaporte con fecha. Así cualquiera puede comprobar que el historial no se alteró después.
                </p>
              </div>
            </div>
            {lot.seal_hash && (
              <p className={`mt-4 rounded-xl p-3 text-sm ${d.sealed_current ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                {d.sealed_current ? "✓ El pasaporte coincide con el último sello." : "Hubo movimientos después del último sello. Podés sellar de nuevo."}
                {lot.seal_tx && (
                  <a href={expertTx(lot.seal_tx)} target="_blank" rel="noreferrer" className="ml-1 font-medium underline">Ver comprobante</a>
                )}
              </p>
            )}
            {(!lot.seal_hash || !d.sealed_current) && (
              <Button onClick={seal} disabled={busy !== null} className="mt-4 w-full">
                {busy && busy !== "move" ? `${busy}…` : "Sellar en Stellar"}
              </Button>
            )}
          </Card>
          <ErrorBox msg={err} />
        </div>
      </div>
    </Page>
  );
}
