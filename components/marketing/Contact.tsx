import { WhatsAppIcon } from "@/components/marketing/WhatsAppIcon";
import { WHATSAPP_CONTACT_URL } from "@/lib/constants/site";

export function Contact() {
  return (
    <section className="frame" id="contact" aria-labelledby="contact-title">
      <div className="pad flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
        <div className="max-w-[46ch]">
          <h2 id="contact-title" className="text-[1.375rem] font-semibold tracking-[-0.02em]">Une question, une idée, un retour ?</h2>
          <p className="mt-2 text-ink-soft">Stage Radar démarre : ton avis compte. Écris-moi directement sur WhatsApp.</p>
        </div>
        {WHATSAPP_CONTACT_URL && (
          <a
            className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg transition-opacity duration-150 hover:opacity-85"
            href={WHATSAPP_CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="M’écrire sur WhatsApp (s’ouvre dans un nouvel onglet)"
          >
            <WhatsAppIcon className="size-11" />
          </a>
        )}
      </div>
    </section>
  );
}