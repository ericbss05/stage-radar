import { and, desc, eq } from "drizzle-orm";
import { companyAnalyses, companyEnrichments, companySites, establishments, unitResults } from "@/db/schema";
import { days, GOOGLE_DATA_TTL_DAYS, isLbaEnabled, TTL } from "../config";
import type { WebsiteResult } from "../enrich/website";
import type { SourceSignal } from "../types";
import type { Db } from "./db";

export async function setEnrichmentStatus(db: Db, siren: string, status: string, now: Date) {
  await db.insert(companyEnrichments).values({ siren, status }).onConflictDoUpdate({ target: companyEnrichments.siren, set: { status, updatedAt: now } });
}

export async function loadEnrichTarget(db: Db, siren: string) {
  const [e] = await db.select().from(establishments).where(and(eq(establishments.siren, siren), eq(establishments.closed, false))).limit(1);
  if (!e) return null;
  const signals = await db.select({ raw: unitResults.rawSignal }).from(unitResults).where(eq(unitResults.siret, e.siret));
  const [site] = await db.select().from(companySites).where(eq(companySites.siren, siren));
  const [analysis] = await db.select().from(companyAnalyses).where(eq(companyAnalyses.siren, siren)).orderBy(desc(companyAnalyses.analyzedAt)).limit(1);
  return {
    company: {
      siren, name: e.name, enseigne: e.enseigne, address: e.address, postcode: e.postcode, city: e.city, lat: e.lat, lng: e.lng,
      lbaWebsite: signals.map((s) => s.raw as SourceSignal).find((s) => isLbaEnabled() && s.source === "lba" && s.website)?.website ?? null,
      placeId: site?.placeId ?? null,
    },
    site: site ?? null,
    analysis: analysis ?? null,
  };
}

export async function saveWebsite(db: Db, siren: string, r: WebsiteResult, now: Date) {
  const status = r.status === "blocked_robots" ? "not_found" : r.status;
  // Un site obtenu via Google ne vit pas plus longtemps que les données Google.
  const ttl = status !== "found" ? TTL.websiteNotFound : r.method === "google_places" ? days(GOOGLE_DATA_TTL_DAYS) : TTL.website;
  const values = {
    siren, url: r.url, status, method: r.method, evidence: r.evidence, placeId: r.placeId,
    resolvedAt: now, expiresAt: new Date(now.getTime() + ttl),
  };
  await db.insert(companySites).values(values).onConflictDoUpdate({ target: companySites.siren, set: { ...values, updatedAt: now } });
}
