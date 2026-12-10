import { SITE } from "@/lib/constants/site";

/** Données structurées (schema.org) pour les moteurs de recherche. */
export function JsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        url: SITE.url,
        name: SITE.name,
        description: SITE.description,
        inLanguage: "fr-FR",
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE.url}/#app`,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "fr-FR",
        audience: { "@type": "Audience", audienceType: "Étudiants à la recherche d'un stage ou d'une alternance" },
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      },
    ],
  };
  // Échappe « < » pour qu'aucune balise ne puisse fermer le script.
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
