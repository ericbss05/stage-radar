import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { logoSvg, BASE } from "@/lib/data";

const WhatsApp = () => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true"><path fill="#25d366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Z" /><path fill="#fff" d="M8.6 7.3c-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 5 4.400 2.500 1 3 .8 3.500.7.600-.1 1.700-.7 1.900-1.400.2-.7.2-1.200.2-1.400-.1-.1-.3-.2-.6-.3l-1.800-.9c-.2-.1-.4-.1-.6.1l-.8 1c-.1.200-.3.200-.6.100-.3-.1-1.200-.4-2.200-1.400-.8-.7-1.400-1.600-1.500-1.900-.2-.3 0-.4.100-.6l.4-.5c.1-.1.200-.3.300-.5.100-.2 0-.4 0-.5l-.8-2.100Z" /></svg>
);

export default function Landing() {
  return (
    <div className="dark min-h-dvh bg-[#0b0b0c] text-white">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-white px-4 py-3 text-[15px] font-medium text-ink">
        <span className="flex items-center gap-3"><span aria-hidden="true" className="size-2.5 rounded-full bg-accent-500" />Stage Radar est en phase bêta</span>
        <Badge variant="accent" className="bg-accent-500 text-[14px] font-semibold text-ink">Gratuit</Badge>
        <Link to="/inscription" className="inline-flex items-center gap-1.5 underline decoration-ink/30 underline-offset-4 hover:decoration-ink">Rejoindre la bêta <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>

      <header className="mx-4 mt-4 flex max-w-[1000px] lg:mx-auto items-center justify-between rounded-full border border-white/10 bg-white/[.03] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5 text-[15px] font-medium"><span aria-hidden="true" className="size-2 rounded-full bg-accent-500" />Stage Radar</div>
        <div className="flex items-center gap-3"><Link to="/connexion" className="px-2 text-[14px] text-white/70 hover:text-white">Se connecter</Link><Button asChild variant="glass" size="sm" className="bg-white text-ink dark:bg-white dark:text-ink"><Link to="/inscription">Rejoindre la bêta</Link></Button></div>
      </header>

      <main id="contenu">
        <section className="mx-auto max-w-[900px] px-5 pb-10 pt-20 text-center sm:pt-28">
          <h1 className="h-hero mx-auto max-w-[16ch] sm:max-w-none">Toutes les offres de stage ne sont pas publiées. Trouve où ça recrute près de toi.</h1>
          <p className="mx-auto mt-8 max-w-[620px] text-[18px] leading-[1.5] text-white/60 sm:text-[20px]">Stage Radar classe les entreprises d’une zone selon leur probabilité de recruter, en explicite les raisons et identifie l’interlocuteur à contacter.</p>
          <div className="mt-10"><Button asChild variant="glass" className="h-14 gap-3 bg-white px-8 text-[17px] text-ink dark:bg-white dark:text-ink"><Link to="/inscription"><WhatsApp />Rejoindre la bêta sur WhatsApp</Link></Button></div>
          <p className="mt-5 text-[14px] text-white/60">Annonces et date d’ouverture sur WhatsApp. Ton numéro reste privé.</p>
        </section>

        <section className="mx-auto max-w-[1000px] px-5 pb-24 pt-10" aria-labelledby="how">
          <h2 id="how" className="text-center text-[15px] font-medium text-white/60">Comment ça marche, en 1 minute</h2>
          <div className="win mt-6 !bg-[#121214] !text-white" style={{ ["--soft" as string]: "rgb(255 255 255 / .6)", ["--line" as string]: "rgb(255 255 255 / .14)", ["--chip" as string]: "rgb(255 255 255 / .09)", ["--fg" as string]: "#fff" }}>
            <div className="flex items-center gap-2 border-b border-white/10 px-6 py-4" aria-hidden="true">
              <i className="size-3 rounded-full bg-white/15" /><i className="size-3 rounded-full bg-white/15" /><i className="size-3 rounded-full bg-white/15" />
              <span className="ml-3 text-[14px] text-white/60">Stage Radar en 1 minute · entreprises fictives</span>
            </div>
            <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[1fr_1.1fr] md:items-center">
              <ol className="space-y-6">
                {[["Tu décris ta recherche", "Poste, ville, rayon, et ton CV si tu veux."], ["Tu fais le tri", "Une carte par entreprise : tu glisses pour garder ou ignorer, avec les raisons du classement."], ["Tu envoies ta candidature", "Stage Radar trouve le bon interlocuteur ; tu valides le message avant l’envoi."]].map(([t, d], i) => (
                  <li key={t} className="flex gap-4"><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-medium">{i + 1}</span><span><b className="block text-[16px] font-medium">{t}</b><span className="text-[14px] text-white/60">{d}</span></span></li>))}
              </ol>
              <div aria-hidden="true" className="relative mx-auto h-[260px] w-full max-w-[340px]">
                <div className="absolute inset-0 translate-y-3 scale-[.95] rounded-3xl bg-white/[.06]" />
                <div className="absolute inset-0 rounded-3xl bg-[#1c1c1f] p-6 shadow-[inset_0_0_0_1px_rgb(255_255_255/.09)]">
                  <div className="flex items-center gap-3"><img className="logo" src={logoSvg(BASE[3])} alt="" width={48} height={48} /><div><p className="text-[17px] font-semibold">Studio Exemple Digital</p><p className="text-[13px] text-white/60">Dijon · 1 km</p></div></div>
                  <p className="mt-4 text-[14px] leading-[1.45] text-white/80">Agence qui crée des campagnes publicitaires et des sites pour des marques locales.</p>
                  <ul className="mt-4 space-y-1.5 text-[13px]"><li className="flex gap-2"><i className="mt-1.5 size-1.5 rounded-full bg-accent-500" />Elle recrute souvent à cette période.</li><li className="flex gap-2"><i className="mt-1.5 size-1.5 rounded-full bg-accent-500" />À 1 km de Dijon, dans ton rayon.</li></ul>
                </div>
              </div>
            </div>
            <div className="flex justify-center pb-6"><span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] py-1 pl-1 pr-4 text-[13px]"><Badge variant="accent" className="bg-accent-500 text-ink">Concept</Badge>Stage Radar · version de travail</span></div>
          </div>
        </section>
      </main>
      <footer className="border-t border-white/10 px-5 py-8 text-center text-[13px] text-white/50">
        Maquette · <Link className="underline underline-offset-4" to="/connexion">Connexion</Link> · <Link className="underline underline-offset-4" to="/inscription">Inscription</Link> · <Link className="underline underline-offset-4" to="/onboarding">Onboarding</Link> · <Link className="underline underline-offset-4" to="/app/radar">Application</Link>
      </footer>
    </div>
  );
}
