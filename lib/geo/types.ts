/** Une commune trouvée. Jamais d'adresse précise : la ville et son centre approximatif suffisent. */
export type Place = {
  /** Nom de la commune (ex. « Dijon »). */
  city: string;
  /** Code postal principal de la commune. */
  postcode: string;
  /** Code INSEE (sert à départager deux communes de même nom). */
  citycode: string;
  /** Coordonnées du centre, arrondies à 2 décimales (environ 1 km) AVANT de sortir de ce module. */
  lat: number;
  lng: number;
  /** Département, pour l'affichage (ex. « Côte-d'Or »). */
  context: string;
};

/** Le service de géocodage ne répond pas (réseau, délai dépassé, réponse inattendue). Réessayer est possible. */
export class GeocoderUnavailableError extends Error {
  constructor() {
    super("Le service de recherche de villes ne répond pas.");
    this.name = "GeocoderUnavailableError";
  }
}

/** Interface unique : on pourrait remplacer la Base Adresse Nationale sans toucher au reste du code. */
export interface Geocoder {
  /** Communes correspondant à la saisie (nom ou code postal), de la plus pertinente à la moins pertinente. */
  searchPlaces(query: string, limit?: number): Promise<Place[]>;
}
