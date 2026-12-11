import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { contactLookups, contactsCache, radarEntries } from "@/db/schema";
import { decrypt } from "@/lib/crypto";
import { isSuppressed } from "@/db/queries/suppression";

type Family = (typeof contactLookups.$inferSelect)["family"];

/**
 * Lecture destinée à l'INTERFACE : état et intitulé du poste seulement.
 * Les colonnes email_enc / first_name_enc ne sont jamais sélectionnées ici.
 */
export async function listLookupsForUser(userId: string) {
  return getDb()
    .select({
      id: contactLookups.id,
      radarEntryId: contactLookups.radarEntryId,
      family: contactLookups.family,
      state: contactLookups.state,
      contactKind: contactLookups.contactKind,
      roleLabel: contactLookups.roleLabel,
    })
    .from(contactLookups)
    .innerJoin(radarEntries, eq(radarEntries.id, contactLookups.radarEntryId))
    .where(eq(radarEntries.userId, userId));
}

export type Decider = { email: string; firstName: string | null; roleLabel: string | null; contactKind: "person" | "generic" };

/**
 * RÉSERVÉ AU SERVEUR (envoi de candidature) : déchiffre le contact. Ne jamais renvoyer ce résultat
 * au navigateur. Refuse si le contact est sur la liste d'opposition.
 */
export async function getDeciderForSend(siren: string, family: Family): Promise<Decider | null> {
  const [row] = await getDb()
    .select({
      outcome: contactsCache.outcome,
      contactKind: contactsCache.contactKind,
      roleLabel: contactsCache.roleLabel,
      emailEnc: contactsCache.emailEnc,
      firstNameEnc: contactsCache.firstNameEnc,
    })
    .from(contactsCache)
    .where(and(eq(contactsCache.siren, siren), eq(contactsCache.family, family)))
    .limit(1);
  if (!row || row.outcome !== "found" || !row.emailEnc || !row.contactKind) return null;
  const email = decrypt(row.emailEnc);
  if (await isSuppressed({ email, siren })) return null;
  return {
    email,
    firstName: row.firstNameEnc ? decrypt(row.firstNameEnc) : null,
    roleLabel: row.roleLabel,
    contactKind: row.contactKind,
  };
}
