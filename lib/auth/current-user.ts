import { cache } from "react";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { findUserByClerkId, upsertUser, type UserProfileInput } from "@/db/queries/users";
import type { User } from "@/db/schema";

export type CurrentUserDeps = {
  getClerkUserId: () => Promise<string | null>;
  findUser: (clerkUserId: string) => Promise<User | null>;
  fetchClerkProfile: (clerkUserId: string) => Promise<UserProfileInput>;
  upsertUser: (input: UserProfileInput) => Promise<User>;
};

/**
 * Logique pure (testable avec des doubles) : session → ligne `users`.
 * Création paresseuse : si le webhook n'est pas encore branché (ou en retard), la première visite crée la ligne.
 */
export async function resolveCurrentUser(deps: CurrentUserDeps): Promise<User | null> {
  const clerkUserId = await deps.getClerkUserId();
  if (!clerkUserId) return null;

  const existing = await deps.findUser(clerkUserId);
  if (existing) return existing.deletedAt ? null : existing;

  const profile = await deps.fetchClerkProfile(clerkUserId);
  return deps.upsertUser(profile);
}

const defaultDeps: CurrentUserDeps = {
  getClerkUserId: async () => (await auth()).userId,
  findUser: findUserByClerkId,
  fetchClerkProfile: async (clerkUserId) => {
    const client = await clerkClient();
    const u = await client.users.getUser(clerkUserId);
    const email = u.primaryEmailAddress?.emailAddress ?? u.emailAddresses[0]?.emailAddress;
    if (!email) throw new Error("Le compte Clerk n'a pas d'adresse email.");
    return { clerkUserId, email, firstName: u.firstName };
  },
  upsertUser,
};

/**
 * Utilisateur de la base correspondant à la session Clerk, ou null sans session.
 * Toute la couche applicative passe par ici : jamais d'identifiant venu du navigateur.
 * Mis en cache le temps d'une requête.
 */
export const getCurrentUser = cache(() => resolveCurrentUser(defaultDeps));
