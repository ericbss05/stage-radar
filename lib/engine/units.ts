import { isLbaEnabled, UNIT_VERSION } from "./config";
import { cellCircle, cellsForZone, departmentsForZone } from "./geo";
import { CONTRACT_SOURCES } from "./referential/contracts";
import { sha256, stableStringify, type SearchSpec } from "./spec";
import type { Source } from "./types";

/** Unité de requête atomique : une source, un code, une zone fixe (§5.1). */
export type UnitParams =
  | { kind: "lba"; rome: string; cell: string; lat: number; lng: number; radiusKm: number; diplomaLevel?: 6 | 7 }
  | { kind: "lbb"; rome: string; cell: string; lat: number; lng: number; radiusKm: number }
  | { kind: "sirene"; naf2025: string; department: string }
  /** Vérification (catégorie juridique, état) d'établissements venus de LBA/LBB. */
  | { kind: "verify"; sirets: string[] };

export type Unit = { key: string; source: Source; params: UnitParams; parentKey?: string };

export function makeUnit(source: Source, params: UnitParams, parentKey?: string): Unit {
  return { key: sha256(stableStringify({ source, v: UNIT_VERSION, params })), source, params, ...(parentKey ? { parentKey } : {}) };
}

export const cellUnit = (source: "lba" | "lbb", rome: string, cell: string, diplomaLevel?: 6 | 7, parentKey?: string) =>
  makeUnit(source, source === "lba" ? { kind: "lba", rome, cell, ...cellCircle(cell), diplomaLevel } : { kind: "lbb", rome, cell, ...cellCircle(cell) }, parentKey);

export function planUnits(spec: SearchSpec, opts: { lbaEnabled?: boolean } = {}): Unit[] {
  const lbaEnabled = opts.lbaEnabled ?? isLbaEnabled();
  const sources = CONTRACT_SOURCES[spec.contract].filter((s) => s !== "lba" || lbaEnabled);
  const out = new Map<string, Unit>();
  const add = (u: Unit) => out.set(u.key, u);
  for (const zone of spec.zones) {
    for (const source of sources) {
      if (source === "sirene") {
        for (const department of departmentsForZone(zone))
          for (const naf2025 of spec.naf2025) add(makeUnit("sirene", { kind: "sirene", naf2025, department }));
      } else {
        for (const cell of cellsForZone(zone))
          for (const rome of spec.romes) add(cellUnit(source, rome, cell, spec.diplomaLevel));
      }
    }
  }
  return [...out.values()];
}
