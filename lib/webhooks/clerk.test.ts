import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { handleClerkWebhook, type ClerkWebhookDeps } from "./clerk";

// Secret factice, jamais un vrai secret Clerk.
const SECRET = "whsec_" + Buffer.from("secret-factice-pour-les-tests-32b").toString("base64");

function signedRequest(payload: object, secret = SECRET): Request {
  const body = JSON.stringify(payload);
  const id = "msg_test_1";
  const ts = Math.floor(Date.now() / 1000).toString();
  const key = Buffer.from(secret.replace("whsec_", ""), "base64");
  const sig = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64");
  return new Request("http://localhost/api/webhooks/clerk", {
    method: "POST",
    body,
    headers: { "svix-id": id, "svix-timestamp": ts, "svix-signature": `v1,${sig}`, "content-type": "application/json" },
  });
}

function makeDeps(): ClerkWebhookDeps & { upsertUser: ReturnType<typeof vi.fn>; deleteUser: ReturnType<typeof vi.fn> } {
  return {
    // Vraie vérification de signature de Clerk, avec le secret factice.
    verify: (req) => verifyWebhook(req as Parameters<typeof verifyWebhook>[0], { signingSecret: SECRET }) as never,
    upsertUser: vi.fn().mockResolvedValue({}),
    deleteUser: vi.fn().mockResolvedValue(true),
  };
}

const created = {
  type: "user.created",
  object: "event",
  data: {
    id: "user_abc",
    first_name: "Camille",
    primary_email_address_id: "idn_2",
    email_addresses: [
      { id: "idn_1", email_address: "autre@exemple.fr" },
      { id: "idn_2", email_address: "camille@exemple.fr" },
    ],
  },
};

describe("webhook Clerk", () => {
  it("signature invalide → 400, aucun effet", async () => {
    const deps = makeDeps();
    const other = "whsec_" + Buffer.from("un-autre-secret-factice-32-octets").toString("base64");
    const res = await handleClerkWebhook(signedRequest(created, other), deps);
    expect(res.status).toBe(400);
    expect(deps.upsertUser).not.toHaveBeenCalled();
  });

  it("requête sans en-têtes de signature → 400", async () => {
    const deps = makeDeps();
    const res = await handleClerkWebhook(new Request("http://localhost/x", { method: "POST", body: "{}" }), deps);
    expect(res.status).toBe(400);
  });

  it("user.created → upsert avec l'email principal et le prénom", async () => {
    const deps = makeDeps();
    const res = await handleClerkWebhook(signedRequest(created), deps);
    expect(res.status).toBe(200);
    expect(deps.upsertUser).toHaveBeenCalledWith({ clerkUserId: "user_abc", email: "camille@exemple.fr", firstName: "Camille" });
  });

  it("user.updated → même upsert (synchronisation)", async () => {
    const deps = makeDeps();
    await handleClerkWebhook(signedRequest({ ...created, type: "user.updated" }), deps);
    expect(deps.upsertUser).toHaveBeenCalledTimes(1);
  });

  it("user.deleted → suppression de l'utilisateur", async () => {
    const deps = makeDeps();
    const res = await handleClerkWebhook(signedRequest({ type: "user.deleted", data: { id: "user_abc", deleted: true } }), deps);
    expect(res.status).toBe(200);
    expect(deps.deleteUser).toHaveBeenCalledWith("user_abc");
  });

  it("événement inconnu → acquitté sans effet", async () => {
    const deps = makeDeps();
    const res = await handleClerkWebhook(signedRequest({ type: "session.created", data: { id: "sess_1" } }), deps);
    expect(res.status).toBe(200);
    expect(deps.upsertUser).not.toHaveBeenCalled();
    expect(deps.deleteUser).not.toHaveBeenCalled();
  });

  it("user.created sans email → 422", async () => {
    const deps = makeDeps();
    const res = await handleClerkWebhook(signedRequest({ type: "user.created", data: { id: "user_x", email_addresses: [] } }), deps);
    expect(res.status).toBe(422);
  });
});
