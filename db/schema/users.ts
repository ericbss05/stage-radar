import { pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, tstz, updatedAt } from "./_helpers";

/**
 * Étudiant, synchronisé depuis Clerk. Seules données d'identité conservées :
 * l'identifiant Clerk, l'email et le prénom (nécessaires à l'envoi des candidatures).
 */
export const users = pgTable("users", {
  id: id(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  firstName: text("first_name"),
  onboardingCompletedAt: tstz("onboarding_completed_at"),
  deletedAt: tstz("deleted_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export type User = typeof users.$inferSelect;
