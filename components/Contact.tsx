import Image from "next/image";
import { LINKEDIN_URL } from "@/lib/site";

export default function Contact() {
  return (
    <section className="frame" id="contact" aria-labelledby="contact-title">
      <div className="pad flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
        <div className="max-w-[46ch]">
          <h2 id="contact-title" className="text-[1.375rem] font-semibold tracking-[-0.02em]">Une question, une idée, un retour ?</h2>
          <p className="mt-2 text-ink-soft">Stage Radar démarre : ton avis compte. Écris-moi directement sur LinkedIn.</p>
        </div>
        <a
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-opacity duration-150 hover:opacity-85"
          href={LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Me contacter sur LinkedIn"
        >
          <Image src="/linkedin-in.png" alt="" width={223} height={223} className="size-7 rounded-md" />
        </a>
      </div>
    </section>
  );
}
