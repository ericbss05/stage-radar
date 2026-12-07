export default function Header() {
  return (
    <header className="fixed inset-x-0 top-[4.25rem] z-50 px-4">
      <div className="glass-ink mx-auto flex max-w-[1100px] items-center justify-between rounded-full py-2 pr-2 pl-5">
        <a className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]" href="#top">
          <span className="size-2 rounded-full bg-orange-500" aria-hidden="true" />
          <span>Stage Radar</span>
        </a>
        <a className="btn btn-white btn-sm" href="#inscription">S’inscrire</a>
      </div>
    </header>
  );
}
