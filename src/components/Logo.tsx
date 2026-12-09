/**
 * Logo de Supply Network.
 * Monograma: dos barras inclinadas que forman una "S" de flujo
 * (la mercadería que va y el pago que vuelve) y un punto cobalto:
 * el momento en que la calidad se verifica y el pago se libera.
 */
export function LogoMark({ className = "h-7 w-7", light = false }: { className?: string; light?: boolean }) {
  const fg = light ? "#ffffff" : "#0a0a0f";
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M9 5h19l-5 9H4z" fill={fg} />
      <path d="M9 18h19l-5 9H4z" fill={fg} opacity="0.55" />
      <circle cx="26.5" cy="25.5" r="3.5" fill="#3443ff" />
    </svg>
  );
}

export function Logo({ light = false, size = "md" }: { light?: boolean; size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="Supply Network">
      <LogoMark light={light} className={size === "lg" ? "h-9 w-9" : "h-7 w-7"} />
      <span className={`${size === "lg" ? "text-xl" : "text-[16px]"} font-medium tracking-[-0.03em] ${light ? "text-white" : "text-ink-950"}`}>
        supply<span className={light ? "text-white/45" : "text-zinc-400"}>/network</span>
      </span>
    </span>
  );
}
