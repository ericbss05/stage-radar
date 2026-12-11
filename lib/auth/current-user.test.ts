import { describe, expect, it, vi } from "vitest";
import type { User } from "@/db/schema";
import { resolveCurrentUser, type CurrentUserDeps } from "./current-user";

const row = (over: Partial<User> = {}): User => ({
  id: "11111111-1111-1111-1111-111111111111",
  clerkUserId: "user_abc",
  email: "camille@exemple.fr",
  firstName: "Camille",
  onboardingCompletedAt: null,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

function deps(over: Partial<CurrentUserDeps> = {}): CurrentUserDeps {
  return {
    getClerkUserId: vi.fn().mockResolvedValue("user_abc"),
    findUser: vi.fn().mockResolvedValue(null),
    fetchClerkProfile: vi.fn().mockResolvedValue({ clerkUserId: "user_abc", email: "camille@exemple.fr", firstName: "Camille" }),
    upsertUser: vi.fn().mockImplementation(async () => row()),
    ...over,
  };
}

describe("resolveCurrentUser", () => {
  it("sans session → null, sans toucher à la base ni à Clerk", async () => {
    const d = deps({ getClerkUserId: vi.fn().mockResolvedValue(null) });
    expect(await resolveCurrentUser(d)).toBeNull();
    expect(d.findUser).not.toHaveBeenCalled();
    expect(d.fetchClerkProfile).not.toHaveBeenCalled();
  });

  it("utilisateur déjà en base → renvoyé tel quel, sans appel à Clerk", async () => {
    const d = deps({ findUser: vi.fn().mockResolvedValue(row()) });
    expect((await resolveCurrentUser(d))?.clerkUserId).toBe("user_abc");
    expect(d.fetchClerkProfile).not.toHaveBeenCalled();
    expect(d.upsertUser).not.toHaveBeenCalled();
  });

  it("utilisateur absent (webhook pas encore reçu) → création paresseuse depuis Clerk", async () => {
    const d = deps();
    const user = await resolveCurrentUser(d);
    expect(d.upsertUser).toHaveBeenCalledWith({ clerkUserId: "user_abc", email: "camille@exemple.fr", firstName: "Camille" });
    expect(user?.email).toBe("camille@exemple.fr");
  });

  it("utilisateur marqué supprimé → null", async () => {
    const d = deps({ findUser: vi.fn().mockResolvedValue(row({ deletedAt: new Date() })) });
    expect(await resolveCurrentUser(d)).toBeNull();
  });
});
