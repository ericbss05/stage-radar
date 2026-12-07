export const SITE = {
  name: "Stage Radar",
  tagline: "Trouve où ça recrute près de chez toi",
  description:
    "Toutes les offres de stage ne sont pas publiées. Stage Radar classe les entreprises d'une zone selon leur probabilité de recruter, en explicite les raisons et identifie l'interlocuteur à contacter. Gratuit.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "fr_FR",
} as const;

/** Texte de consentement exact : il est enregistré avec chaque inscription. */
export const CONSENT_TEXT =
  "J'accepte de recevoir un email quand Stage Radar ouvre. Je peux me désinscrire à tout moment.";

/** Ton profil LinkedIn : à remplacer par ton adresse exacte. */
export const LINKEDIN_URL = "https://www.linkedin.com/in/eric-buisson-85b354298/";
