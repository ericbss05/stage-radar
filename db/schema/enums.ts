import { pgEnum } from "drizzle-orm/pg-core";

/** Type de recherche de l'étudiant. */
export const contractKind = pgEnum("contract_kind", ["stage", "alternance"]);

/** Famille de poste visé : sert à choisir le décideur à contacter. */
export const jobFamily = pgEnum("job_family", ["sales", "marketing"]);

export const consentType = pgEnum("consent_type", [
  "cgu",
  "profil",
  "cv_analysis",
  "analytics",
  "newsletter_beta",
]);

export const cvStatus = pgEnum("cv_status", ["none", "analyzing", "analyzed"]);

export const siteStatus = pgEnum("site_status", ["found", "not_found", "ambiguous"]);

export const radarStatus = pgEnum("radar_status", ["new", "kept", "ignored"]);

export const lookupState = pgEnum("lookup_state", [
  "pending",
  "running",
  "queued",
  "ready",
  "sent",
  "no_contact",
  "failed",
]);

/** Ce que la recherche a trouvé : une personne (décideur) ou une adresse générale. */
export const contactKind = pgEnum("contact_kind", ["person", "generic"]);

/** Résultat mis en cache : un contact, ou la preuve qu'il n'y en a pas. */
export const cacheOutcome = pgEnum("cache_outcome", ["found", "not_found"]);

export const verificationStatus = pgEnum("verification_status", [
  "verified",
  "unverified",
  "risky",
]);

export const sendStatus = pgEnum("send_status", [
  "queued",
  "sent",
  "delivered",
  "bounced",
  "failed",
]);

export const suppressionReason = pgEnum("suppression_reason", [
  "recipient_request",
  "company_request",
  "bounce",
  "complaint",
]);

export const auditEventType = pgEnum("audit_event_type", [
  "data_export_requested",
  "account_deleted",
  "consent_withdrawn",
  "application_sent",
]);
