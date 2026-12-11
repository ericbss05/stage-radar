import { clerkClient } from "@clerk/nextjs/server";
import { deleteUserByClerkId } from "@/db/queries/users";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { User } from "@/db/schema";

export type DeleteDeps = {
  getUser: () => Promise<User | null>;
  deleteClerkUser: (clerkUserId: string) => Promise<void>;
  /** Écrit l'événement d'audit puis supprime la ligne `users` (cascade sur toutes les données). */
  deleteDbUser: (clerkUserId: string) => Promise<boolean>;
};

/** Suppression de compte (droit à l'effacement) : d'abord chez Clerk, puis en base. */
export async function deleteAccountWith(deps: DeleteDeps): Promise<{ ok: true }> {
  const user = await deps.getUser();
  if (!user) throw new Error("Non connecté.");
  // Si Clerk échoue, rien n'est supprimé en base : l'utilisateur peut réessayer.
  await deps.deleteClerkUser(user.clerkUserId);
  // Si la base échoue ici, le webhook user.deleted refera la suppression.
  await deps.deleteDbUser(user.clerkUserId);
  return { ok: true };
}

export const deleteAccountDefault = () =>
  deleteAccountWith({
    getUser: getCurrentUser,
    deleteClerkUser: async (id) => {
      const client = await clerkClient();
      await client.users.deleteUser(id);
    },
    deleteDbUser: deleteUserByClerkId,
  });
