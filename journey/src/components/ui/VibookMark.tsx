/* eslint-disable @next/next/no-img-element */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Vibook's app icon (vibook.app) + wordmark. Vibook's own identity is monochrome black on white. */
export default function VibookMark({ size = 20, label = true, className = "" }: { size?: number; label?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`} dir="ltr">
      <img src={`${BASE}/vibook/vibook-icon.png`} alt={label ? "" : "Vibook"} width={size} height={size} className="rounded-[22%] border border-black/10" />
      {label && (
        <span className="font-bold tracking-tight text-[#0a0a0a]" style={{ fontSize: Math.max(13, size * 0.8) }}>
          Vibook
        </span>
      )}
    </span>
  );
}
