export type Source = "lba" | "lbb" | "sirene";
export type Contract = "stage" | "alternance";
export type SizeBand = "tpe" | "pme" | "eti" | "ge";
export type LatLng = { lat: number; lng: number };
export type Zone = LatLng & { radiusKm: number };

/** Signal d'une source sur un établissement (SIRET), avant et après vérification Sirene. */
export type SourceSignal = {
  siret: string;
  source: Source;
  rome?: string;
  rank?: number;
  hiringPotential?: number;
  enseigne?: string | null;
  lat?: number | null;
  lng?: number | null;
  website?: string | null;
};

/** Établissement tel que renvoyé par Sirene (source de référence). */
export type SireneRecord = {
  siret: string;
  siren: string;
  name: string;
  enseigne: string | null;
  naf: string | null;
  categorieJuridique: string | null;
  headcountCode: string | null;
  address: string | null;
  postcode: string | null;
  communeCode: string | null;
  city: string | null;
  lambertX: number | null;
  lambertY: number | null;
  active: boolean;
  diffusible: boolean;
};
