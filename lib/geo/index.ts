import { createBanGeocoder } from "./ban";
import type { Geocoder } from "./types";

export type { Geocoder, Place } from "./types";
export { GeocoderUnavailableError } from "./types";

/** Seule implémentation branchée pour l'instant. Les tests injectent un faux géocodeur. */
export const defaultGeocoder: Geocoder = createBanGeocoder();
