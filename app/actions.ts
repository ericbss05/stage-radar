"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { waitlist } from "@/db/schema";

/**
 * Désinscription : supprime la ligne correspondant au jeton (droit à l'effacement).
 * Conservée pour les emails collectés avant le passage à WhatsApp.
 * L'inscription par email (ancienne action « subscribe ») a été retirée.
 */
export async function unsubscribe(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) return;
  await getDb().delete(waitlist).where(eq(waitlist.unsubscribeToken, token));
}
