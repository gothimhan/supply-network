export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-6 py-24">
      <div className="max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
          Pura Vida Hackathon · Stellar · Trustless Work
        </p>
        <h1 className="mt-4 text-5xl font-bold tracking-tight text-slate-900">
          Supply Network
        </h1>
        <p className="mt-6 text-lg leading-8 text-slate-600">
          Abastecimiento entre empresas con pagos en USDC protegidos por escrow.
          El pago se libera cuando la calidad recibida cumple lo pactado, y cada
          lote queda con un historial verificable por QR.
        </p>
        <p className="mt-10 inline-block rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-800">
          En construcción
        </p>
      </div>
    </main>
  );
}
