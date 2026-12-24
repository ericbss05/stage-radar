import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  applications, auditEvents, companies, consents, contactLookups, cvDocuments, cvEducation, cvExperiences,
  cvLanguages, cvSkills, exposures, permissions, quotaUsage, radarEntries, radars, searchLocations, searchProfileJobs, searchProfiles, users,
} from "@/db/schema";

/**
 * Toutes les données d'un utilisateur, colonne par colonne. Volontairement SANS `contacts_cache`
 * (email et prénom de décideur) et sans clé de stockage interne du CV : un contact n'est jamais renvoyé
 * à l'interface, pas même dans l'export (voir lib/account/export.ts).
 */
export async function loadUserData(userId: string) {
  const db = getDb();
  const [user] = await db
    .select({ email: users.email, firstName: users.firstName, onboardingCompletedAt: users.onboardingCompletedAt, createdAt: users.createdAt })
    .from(users).where(eq(users.id, userId));
  const [profile] = await db.select().from(searchProfiles).where(eq(searchProfiles.userId, userId));
  const jobs = profile
    ? await db
        .select({ jobRef: searchProfileJobs.jobRef, label: searchProfileJobs.label, family: searchProfileJobs.family, position: searchProfileJobs.position })
        .from(searchProfileJobs).where(eq(searchProfileJobs.searchProfileId, profile.id))
    : [];
  const locations = profile
    ? await db
        .select({ city: searchLocations.city, postcode: searchLocations.postcode, lat: searchLocations.lat, lng: searchLocations.lng, radiusKm: searchLocations.radiusKm, position: searchLocations.position })
        .from(searchLocations).where(eq(searchLocations.searchProfileId, profile.id))
    : [];
  return {
    user,
    searchProfile: profile ? { ...profile, id: undefined, userId: undefined, jobs, locations } : null,
    consents: await db.select({ type: consents.type, granted: consents.granted, textVersion: consents.textVersion, createdAt: consents.createdAt }).from(consents).where(eq(consents.userId, userId)),
    permissions: (await db.select({ sendApplications: permissions.sendApplications, attachCv: permissions.attachCv, nightlyRefresh: permissions.nightlyRefresh }).from(permissions).where(eq(permissions.userId, userId)))[0] ?? null,
    cv: {
      document: (await db.select({ status: cvDocuments.status, displayName: cvDocuments.displayName, analyzedAt: cvDocuments.analyzedAt, sizeBytes: cvDocuments.sizeBytes }).from(cvDocuments).where(eq(cvDocuments.userId, userId)))[0] ?? null,
      education: await db.select({ degree: cvEducation.degree, field: cvEducation.field, endYear: cvEducation.endYear }).from(cvEducation).where(eq(cvEducation.userId, userId)),
      experiences: await db.select({ title: cvExperiences.title, sector: cvExperiences.sector, durationMonths: cvExperiences.durationMonths, summary: cvExperiences.summary }).from(cvExperiences).where(eq(cvExperiences.userId, userId)),
      skills: await db.select({ label: cvSkills.label, kind: cvSkills.kind }).from(cvSkills).where(eq(cvSkills.userId, userId)),
      languages: await db.select({ language: cvLanguages.language, level: cvLanguages.level }).from(cvLanguages).where(eq(cvLanguages.userId, userId)),
    },
    radar: await db
      .select({
        siren: companies.siren, company: companies.name, city: companies.city, score: radarEntries.score,
        scoreSignal: radarEntries.scoreSignal, scoreFit: radarEntries.scoreFit, scoreSize: radarEntries.scoreSize,
        scoreProximity: radarEntries.scoreProximity, reasons: radarEntries.reasons, status: radarEntries.status, decidedAt: radarEntries.decidedAt,
      })
      .from(radarEntries).innerJoin(companies, eq(companies.id, radarEntries.companyId)).where(eq(radarEntries.userId, userId)),
    engineRadar: (await db.select({ spec: radars.spec, lastRunAt: radars.lastRunAt, lastActiveAt: radars.lastActiveAt }).from(radars).where(eq(radars.userId, userId)))[0] ?? null,
    exposures: await db.select({ siren: exposures.siren, siret: exposures.siret, shownAt: exposures.shownAt, action: exposures.action }).from(exposures).where(eq(exposures.userId, userId)),
    contactLookups: await db
      .select({ siren: companies.siren, family: contactLookups.family, state: contactLookups.state, contactKind: contactLookups.contactKind, roleLabel: contactLookups.roleLabel })
      .from(contactLookups)
      .innerJoin(radarEntries, eq(radarEntries.id, contactLookups.radarEntryId))
      .innerJoin(companies, eq(companies.id, radarEntries.companyId))
      .where(eq(radarEntries.userId, userId)),
    applications: await db
      .select({ siren: companies.siren, subject: applications.subject, body: applications.body, cvAttached: applications.cvAttached, status: applications.status, sentAt: applications.sentAt, repliedAt: applications.repliedAt })
      .from(applications).innerJoin(companies, eq(companies.id, applications.companyId)).where(eq(applications.userId, userId)),
    quotaUsage: await db.select({ day: quotaUsage.day, lookups: quotaUsage.lookups }).from(quotaUsage).where(eq(quotaUsage.userId, userId)),
    auditEvents: await db.select({ type: auditEvents.type, createdAt: auditEvents.createdAt }).from(auditEvents).where(eq(auditEvents.userId, userId)),
  };
}

export async function recordAuditEvent(userId: string, type: (typeof auditEvents.$inferInsert)["type"]) {
  await getDb().insert(auditEvents).values({ userId, type });
}
