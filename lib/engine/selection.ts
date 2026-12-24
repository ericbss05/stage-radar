import { CROWD_PENALTY, CROWD_THRESHOLD, EXPLORATION_EVERY, EXPLORATION_RANKS, MAX_PER_COMMUNE, MAX_PER_SECTOR } from "./config";
import { sha256 } from "./spec";

export type Selectable = { siret: string; siren: string; score: number; naf: string | null; communeCode: string | null; shownThisWeek?: number };

/** Générateur déterministe : même étudiant, même jour, mêmes données → même sélection. */
export function seededRandom(seed: string) {
  let a = parseInt(sha256(seed).slice(0, 8), 16);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Politique de sélection (§8.2), séparée du score : nouveauté, diversité, exploration, effet de foule. */
export function selectDaily<T extends Selectable>(candidates: readonly T[], opts: { quota: number; excludedSirens: ReadonlySet<string>; seed: string }): T[] {
  const effective = (c: Selectable) => c.score - ((c.shownThisWeek ?? 0) > CROWD_THRESHOLD ? CROWD_PENALTY : 0);
  const seen = new Set(opts.excludedSirens);
  const ranked = [...candidates]
    .sort((a, b) => effective(b) - effective(a) || a.siret.localeCompare(b.siret))
    .filter((c) => !seen.has(c.siren) && (seen.add(c.siren), true));

  const picked: T[] = [];
  const taken = new Set<string>();
  const sectors = new Map<string, number>(), communes = new Map<string, number>();
  const sectorOf = (c: T) => c.naf?.slice(0, 2) ?? `?${c.siret}`;
  const communeOf = (c: T) => c.communeCode ?? `?${c.siret}`;
  const fits = (c: T, commune: boolean) =>
    !taken.has(c.siret) && (sectors.get(sectorOf(c)) ?? 0) < MAX_PER_SECTOR && (!commune || (communes.get(communeOf(c)) ?? 0) < MAX_PER_COMMUNE);
  const take = (c: T) => {
    picked.push(c);
    taken.add(c.siret);
    sectors.set(sectorOf(c), (sectors.get(sectorOf(c)) ?? 0) + 1);
    communes.set(communeOf(c), (communes.get(communeOf(c)) ?? 0) + 1);
  };
  const fill = (upTo: number, commune: boolean) => {
    for (const c of ranked) if (picked.length < upTo && fits(c, commune)) take(c);
  };

  const exploration = Math.floor(opts.quota / EXPLORATION_EVERY);
  fill(opts.quota - exploration, true);
  const random = seededRandom(opts.seed);
  for (let i = 0; i < exploration; i++) {
    const pool = ranked.slice(EXPLORATION_RANKS[0] - 1, EXPLORATION_RANKS[1]).filter((c) => fits(c, true));
    let r = random() * pool.reduce((s, c) => s + Math.max(1, effective(c)), 0);
    const choice = pool.find((c) => (r -= Math.max(1, effective(c))) <= 0);
    if (choice) take(choice);
  }
  fill(opts.quota, true);
  // Une petite ville n'a qu'une commune : on relâche ce critère (jamais celui du secteur) pour servir le quota.
  fill(opts.quota, false);
  return picked;
}
