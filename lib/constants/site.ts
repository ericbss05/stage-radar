export const SITE = {
  name: "Stage Radar",
  tagline: "Trouve où ça recrute près de chez toi",
  description:
    "Toutes les offres de stage ne sont pas publiées. Stage Radar classe les entreprises d'une zone selon leur probabilité de recruter, en explicite les raisons et identifie l'interlocuteur à contacter. Gratuit.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "fr_FR",
} as const;

/**
 * Le site est indexable seulement si SITE_INDEXABLE=true (à activer au lancement public de la bêta).
 * Sinon : balise robots « noindex » et robots.txt qui interdit tout.
 */
export const SITE_INDEXABLE = process.env.SITE_INDEXABLE === "true";

/**
 * Lien d'invitation du canal WhatsApp de la bêta (WHATSAPP_CHANNEL_URL).
 * Vide ou absent : les boutons s'affichent désactivés (ou sont masqués), le build ne casse pas.
 */
export const WHATSAPP_CHANNEL_URL: string | undefined =
  process.env.WHATSAPP_CHANNEL_URL?.trim() || undefined;

/** Ton profil LinkedIn : à remplacer par ton adresse exacte. */
export const WHATSAPP_CONTACT_URL = "https://wa.me/33668087235";
