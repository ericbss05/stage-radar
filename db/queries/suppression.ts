import { eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { suppressionList } from "@/db/schema";
import { hashEmail } from "@/lib/crypto";

/** À appeler avant toute recherche de contact (siren) et tout envoi (email + siren). */
export async function isSuppressed(target: { email?: string; siren?: string }): Promise<boolean> {
  const conditions = [];
  if (target.email) conditions.push(eq(suppressionList.emailHash, hashEmail(target.email)));
  if (target.siren) conditions.push(eq(suppressionList.siren, target.siren));
  if (conditions.length === 0) return false;
  const [row] = await getDb()
    .select({ id: suppressionList.id })
    .from(suppressionList)
    .where(or(...conditions))
    .limit(1);
  return Boolean(row);
}
