import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditEvents, users, type User } from "@/db/schema";

export type UserProfileInput = { clerkUserId: string; email: string; firstName: string | null };

export async function findUserByClerkId(clerkUserId: string): Promise<User | null> {
  const [row] = await getDb().select().from(users).where(eq(users.clerkUserId, clerkUserId)).limit(1);
  return row ?? null;
}

/** Crée ou met à jour l'utilisateur (clé : identifiant Clerk). Idempotent. */
export async function upsertUser(input: UserProfileInput): Promise<User> {
  const [row] = await getDb()
    .insert(users)
    .values(input)
    .onConflictDoUpdate({
      target: users.clerkUserId,
      set: { email: input.email, firstName: input.firstName },
    })
    .returning();
  return row;
}

/**
 * Supprime l'utilisateur ; les clés étrangères en CASCADE effacent toutes ses données
 * (profil, CV, radar, sélection, contacts demandés, candidatures, quotas). Un événement d'audit
 * est écrit AVANT (son user_id passera à NULL, sans donnée personnelle).
 * Renvoie false si l'utilisateur n'existait pas (déjà supprimé).
 */
export async function deleteUserByClerkId(clerkUserId: string): Promise<boolean> {
  const db = getDb();
  const user = await findUserByClerkId(clerkUserId);
  if (!user) return false;
  await db.insert(auditEvents).values({ userId: user.id, type: "account_deleted" });
  await db.delete(users).where(eq(users.id, user.id));
  return true;
}
