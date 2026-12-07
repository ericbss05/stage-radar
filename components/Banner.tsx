export default function Banner() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] bg-white shadow-[0_1px_0_rgb(11_11_12/0.12),0_8px_24px_-12px_rgb(0_0_0/0.5)]">
      <a
        href="#inscription"
        className="mx-auto flex min-h-12 max-w-[1100px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2.5 text-center text-[0.9375rem] font-semibold tracking-[-0.01em] text-ink sm:text-[1.0625rem]"
      >
        <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex size-full rounded-full bg-orange-500 opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex size-2.5 rounded-full bg-orange-500" />
        </span>
        <span>Premiers utilisateurs recherchés</span>
        <span className="tag !h-7 !px-3 !text-[0.8125rem]">Gratuit</span>
        <span className="underline underline-offset-4 decoration-ink/30 max-sm:hidden">Réserver ma place →</span>
      </a>
    </div>
  );
}
