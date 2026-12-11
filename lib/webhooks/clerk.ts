import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { deleteUserByClerkId, upsertUser, type UserProfileInput } from "@/db/queries/users";

type ClerkEvent = {
  type: string;
  data: {
    id?: string;
    first_name?: string | null;
    primary_email_address_id?: string | null;
    email_addresses?: { id: string; email_address: string }[];
  };
};

export type ClerkWebhookDeps = {
  verify: (req: Request) => Promise<ClerkEvent>;
  upsertUser: (input: UserProfileInput) => Promise<unknown>;
  deleteUser: (clerkUserId: string) => Promise<boolean>;
};

const defaultDeps: ClerkWebhookDeps = {
  verify: (req) => verifyWebhook(req as Parameters<typeof verifyWebhook>[0]) as unknown as Promise<ClerkEvent>,
  upsertUser,
  deleteUser: deleteUserByClerkId,
};

/**
 * Traite un webhook Clerk. Signature invalide → 400. Événements gérés : user.created, user.updated
 * (synchronisation de l'email et du prénom), user.deleted (suppression en cascade de toutes les données).
 * Les autres événements sont acquittés sans effet. Les réponses ne contiennent aucune donnée personnelle.
 */
export async function handleClerkWebhook(req: Request, deps: ClerkWebhookDeps = defaultDeps): Promise<Response> {
  let event: ClerkEvent;
  try {
    event = await deps.verify(req);
  } catch {
    return Response.json({ error: "Signature invalide." }, { status: 400 });
  }

  const { data } = event;
  if (!data.id) return Response.json({ error: "Événement sans identifiant." }, { status: 400 });

  if (event.type === "user.created" || event.type === "user.updated") {
    const emails = data.email_addresses ?? [];
    const email = (emails.find((e) => e.id === data.primary_email_address_id) ?? emails[0])?.email_address;
    if (!email) return Response.json({ error: "Aucune adresse email." }, { status: 422 });
    await deps.upsertUser({ clerkUserId: data.id, email, firstName: data.first_name ?? null });
    return Response.json({ ok: true });
  }

  if (event.type === "user.deleted") {
    const deleted = await deps.deleteUser(data.id);
    return Response.json({ ok: true, deleted });
  }

  return Response.json({ ok: true, ignored: true });
}
