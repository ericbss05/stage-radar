import { cellToBoundary, cellToChildren, cellToLatLng, getResolution, gridDisk, latLngToCell } from "h3-js";
import proj4 from "proj4";
import departments from "./referential/departments.json";
import { H3_BASE_RES } from "./config";
import type { LatLng, Zone } from "./types";

const rad = (d: number) => (d * Math.PI) / 180;

export function distanceKm(a: LatLng, b: LatLng): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Cercle qui couvre toute la cellule (centre + distance au sommet le plus éloigné + 1 km). */
export function cellCircle(cell: string): { lat: number; lng: number; radiusKm: number } {
  const [lat, lng] = cellToLatLng(cell);
  const circum = Math.max(...cellToBoundary(cell).map(([y, x]) => distanceKm({ lat, lng }, { lat: y, lng: x })));
  return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5, radiusKm: Math.ceil(circum + 1) };
}

/** Cellules fixes qui touchent le disque (légèrement généreux : le filtre de distance est refait en local). */
export function cellsForZone(z: Zone, res = H3_BASE_RES): string[] {
  const origin = latLngToCell(z.lat, z.lng, res);
  const circum = cellCircle(origin).radiusKm - 1;
  const k = Math.ceil((z.radiusKm + circum) / (circum * 1.4)) + 1;
  return gridDisk(origin, k)
    .filter((c) => {
      const [lat, lng] = cellToLatLng(c);
      return distanceKm(z, { lat, lng }) <= z.radiusKm + circum * 0.9;
    })
    .sort();
}

export const childCells = (cell: string) => cellToChildren(cell, getResolution(cell) + 1);
export const resolutionOf = getResolution;

type Ring = [number, number][];
const DEPS = departments.departments as unknown as Record<string, Ring[]>;

function inRing(p: LatLng, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > p.lat !== yj > p.lat && p.lng < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance d'un point au contour (projection plane locale, suffisante à l'échelle d'un rayon). */
function edgeDistanceKm(p: LatLng, ring: Ring): number {
  const kx = 111.32 * Math.cos(rad(p.lat)), ky = 110.57;
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = (ring[j][0] - p.lng) * kx, ay = (ring[j][1] - p.lat) * ky;
    const dx = (ring[i][0] - p.lng) * kx - ax, dy = (ring[i][1] - p.lat) * ky - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

export function departmentsForZone(z: Zone): string[] {
  return Object.entries(DEPS)
    .filter(([, rings]) => rings.some((r) => inRing(z, r) || edgeDistanceKm(z, r) <= z.radiusKm))
    .map(([code]) => code)
    .sort();
}

const LAMBERT93 = "+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs";

/**
 * Lambert 93 → WGS84. Valable pour la métropole uniquement (les DOM utilisent d'autres projections) :
 * renvoie null hors emprise, le géocodage BAN prend alors le relais.
 */
export function lambert93ToLatLng(x: number | null, y: number | null): LatLng | null {
  if (x == null || y == null || !(x > 0 && x < 1_300_000 && y > 6_000_000 && y < 7_200_000)) return null;
  const [lng, lat] = proj4(LAMBERT93, "WGS84", [x, y]);
  return { lat, lng };
}
