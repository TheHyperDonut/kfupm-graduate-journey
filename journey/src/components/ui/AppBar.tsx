/** University bar: solid petrol, plain wordmark text, the brand stripe at its foot. */
export default function AppBar({ batch, children }: { batch: number | string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 bg-petrol pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-[max(1rem,env(safe-area-inset-left))] lg:px-8">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xs text-white/70">جامعة الملك فهد للبترول والمعادن</p>
          <p className="truncate text-[15px] font-semibold">رحلة الخريج · الدفعة {batch}</p>
        </div>
        {children}
      </div>
      <div className="brand-stripe" />
    </header>
  );
}
