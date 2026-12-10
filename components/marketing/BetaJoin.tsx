import { WhatsAppIcon } from "@/components/marketing/WhatsAppIcon";
import { WHATSAPP_CHANNEL_URL } from "@/lib/constants/site";

/** Bouton d'accès à la bêta : lien vers le canal WhatsApp. Aucune donnée n'est collectée par le site. */
export function BetaJoin() {
  return (
    <div className="mx-auto mt-10 grid max-w-[520px] justify-items-center gap-3 motion-safe:animate-settle [animation-delay:300ms]">
      {WHATSAPP_CHANNEL_URL ? (
        <a
          className="btn btn-white"
          href={WHATSAPP_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Rejoindre la bêta sur le canal WhatsApp de Stage Radar (s’ouvre dans un nouvel onglet)"
        >
          <WhatsAppIcon className="size-5" />
          Rejoindre la bêta sur WhatsApp
        </a>
      ) : (
        <button className="btn btn-white" type="button" disabled aria-disabled="true">
          <WhatsAppIcon className="size-5" />
          Rejoindre la bêta sur WhatsApp
        </button>
      )}
      <p className="px-2 text-center text-[0.8125rem] text-white/60">
        {WHATSAPP_CHANNEL_URL
          ? "Annonces et date d’ouverture sur WhatsApp. Ton numéro reste privé."
          : "Le canal WhatsApp ouvre bientôt."}
      </p>
    </div>
  );
}