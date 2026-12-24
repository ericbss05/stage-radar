import { inngest } from "./client";

/** Déclenche la recherche. Sans Inngest configuré (ou en panne), l'onboarding ne doit pas échouer. */
export async function requestRadar(userId: string) {
  if (!process.env.INNGEST_EVENT_KEY && !process.env.INNGEST_DEV) return;
  try {
    await inngest.send({ name: "radar/created", data: { userId } });
  } catch {
    console.error("Inngest : événement radar/created non envoyé.");
  }
}
