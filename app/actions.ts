"use server";

import { createHash } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { waitlist } from "@/db/schema";
import { CONSENT_TEXT } from "@/lib/site";
import { subscribeSchema } from "@/lib/validation";

export type SubscribeState = { status: "idle" | "ok" | "error"; message: string; email?: string };

const OK: SubscribeState = {
  status: "ok",
  message: "Merci, c'est noté. Tu recevras un email à l'ouverture.",
};
const MAX_PER_HOUR = 5;

async function hashedIp(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip");
  if (!ip) return null;
  return createHash("sha256").update(`${process.env.IP_HASH_SALT ?? ""}${ip}`).digest("hex");
}

export async function subscribe(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  // Champ piège : un humain ne le voit pas. Un robot le remplit : on fait semblant que tout va bien.
  if (String(formData.get("company") ?? "") !== "") return OK;

  const parsed = subscribeSchema.safeParse({
    email: formData.get("email"),
    kind: formData.get("kind") ?? "both",
    source: formData.get("source") ?? "footer",
    consent: formData.get("consent"),
  });
  const rawEmail = String(formData.get("email") ?? "");
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Vérifie le formulaire.", email: rawEmail };
  }

  try {
    const db = getDb();
    const ipHash = await hashedIp();

    if (ipHash) {
      const since = new Date(Date.now() - 60 * 60 * 1000);
      const [row] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(waitlist)
        .where(and(eq(waitlist.ipHash, ipHash), gt(waitlist.createdAt, since)));
      if ((row?.n ?? 0) >= MAX_PER_HOUR) {
        return { status: "error", message: "Trop d'essais. Réessaie dans une heure.", email: parsed.data.email };
      }
    }

    // Déjà inscrit : on répond pareil (on ne révèle pas qui est dans la liste).
    await db
      .insert(waitlist)
      .values({
        email: parsed.data.email,
        kind: parsed.data.kind,
        source: parsed.data.source,
        consentText: CONSENT_TEXT,
        ipHash,
      })
      .onConflictDoNothing({ target: waitlist.email });

    return OK;
  } catch (err) {
    console.error("subscribe failed", err);
    return { status: "error", message: "Une erreur est survenue. Réessaie dans un moment.", email: parsed.data.email };
  }
}

/** Désinscription : supprime la ligne correspondant au jeton (droit à l'effacement). */
export async function unsubscribe(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) return;
  await getDb().delete(waitlist).where(eq(waitlist.unsubscribeToken, token));
}
