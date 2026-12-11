import { Brand } from "@/components/shared/Brand";
import Link from "next/link";

export function Header() {
  return (
    <header className="fixed inset-x-0 top-[4.25rem] z-50 px-4">
      <div className="glass-ink mx-auto flex max-w-[1100px] items-center justify-between rounded-full py-2 pr-2 pl-5">
        <a className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]" href="#top">
          <Brand />
        </a>
        <nav aria-label="Compte" className="flex items-center gap-1.5">
          <Link className="btn btn-ghost btn-sm" href="/connexion">Se connecter</Link>
          <Link className="btn btn-white btn-sm" href="/inscription">Rejoindre la bêta</Link>
        </nav>
      </div>
    </header>
  );
}
