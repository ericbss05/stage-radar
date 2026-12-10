import { Brand } from "@/components/shared/Brand";
import { WHATSAPP_CHANNEL_URL } from "@/lib/constants/site";

export function Header() {
  return (
    <header className="fixed inset-x-0 top-[4.25rem] z-50 px-4">
      <div className="glass-ink mx-auto flex max-w-[1100px] items-center justify-between rounded-full py-2 pr-2 pl-5">
        <a className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]" href="#top">
          <Brand />
        </a>
        {WHATSAPP_CHANNEL_URL && (
          <a
            className="btn btn-white btn-sm"
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Rejoindre la bêta sur le canal WhatsApp (s’ouvre dans un nouvel onglet)"
          >
            Rejoindre la bêta
          </a>
        )}
      </div>
    </header>
  );
}
