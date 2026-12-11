import Link from "next/link";
import { WhatsAppIcon } from "@/components/marketing/WhatsAppIcon";
import { WHATSAPP_CHANNEL_URL } from "@/lib/constants/site";

/** Accès à la bêta : inscription sur le site ; le canal WhatsApp reste un lien secondaire d'annonces. */
export function BetaJoin() {
  return (
    <div className="mx-auto mt-10 grid max-w-[520px] justify-items-center gap-3 motion-safe:animate-settle [animation-delay:300ms]">
      <Link className="btn btn-white" href="/inscription">
        Rejoindre la bêta
      </Link>
      {WHATSAPP_CHANNEL_URL && (
        <a
          className="inline-flex items-center gap-2 text-[0.8125rem] text-white/70 underline-offset-4 hover:underline"
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Suivre les annonces sur le canal WhatsApp de Stage Radar (s’ouvre dans un nouvel onglet)"
        >
          <WhatsAppIcon className="size-4" />
          Suivre les annonces sur WhatsApp
        </a>
      )}
    </div>
  );
}
