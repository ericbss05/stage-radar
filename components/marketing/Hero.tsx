import { BetaJoin } from "@/components/marketing/BetaJoin";

export function Hero() {
  return (
    <section className="hero">
      <div className="grain" aria-hidden="true" />
      <div className="arc arc-mid" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1100px] px-5 pt-[clamp(12rem,16vw,14rem)] pb-[clamp(3rem,7vw,6rem)] text-center">
        <h1 className="display mx-auto max-w-[24ch] motion-safe:animate-settle [animation-delay:60ms]">
          Toutes les offres de stage ne sont pas publiées. Trouve où ça recrute près de toi.
        </h1>
        <h2 className="lede on-dark mx-auto mt-7 max-w-[52ch] motion-safe:animate-settle [animation-delay:160ms]">
          Stage Radar classe les entreprises d’une zone selon leur probabilité de recruter, en explicite les raisons et identifie l’interlocuteur à contacter.
        </h2>

        <div id="beta" className="scroll-mt-28"><BetaJoin /></div>

        <p className="label on-dark mt-[clamp(3rem,6vw,5rem)] motion-safe:animate-settle [animation-delay:400ms]">Comment ça marche, en 1 minute</p>

        {/* Vidéo : 59 s, textes incrustés (pas de voix), musique d'ambiance synthétisée */}
        <div className="mx-auto mt-4 max-w-[980px] text-left motion-safe:animate-settle [animation-delay:480ms]" id="video-wrap">
          <div className="win" id="video">
            <div className="win-bar"><i /><i /><i /><span>Stage Radar en 1 minute · entreprises fictives</span></div>
            <video
              className="block aspect-video w-full rounded-b-[inherit] bg-ink"
              src="/stage-radar-vsl.mp4"
              poster="/poster.jpg"
              controls
              playsInline
              preload="none"
              width={1920}
              height={1080}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
