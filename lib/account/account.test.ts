import { describe, expect, it, vi } from "vitest";
import type { User } from "@/db/schema";
import { deleteAccountWith } from "./delete";
import { exportMyDataWith, stripForbidden } from "./export";

const user = { id: "u1", clerkUserId: "user_abc" } as User;

describe("deleteAccount", () => {
  it("supprime chez Clerk puis en base, dans cet ordre", async () => {
    const order: string[] = [];
    await deleteAccountWith({
      getUser: async () => user,
      deleteClerkUser: async () => void order.push("clerk"),
      deleteDbUser: async () => (order.push("db"), true),
    });
    expect(order).toEqual(["clerk", "db"]);
  });

  it("si Clerk échoue, ne touche pas à la base", async () => {
    const deleteDbUser = vi.fn();
    await expect(
      deleteAccountWith({ getUser: async () => user, deleteClerkUser: async () => { throw new Error("clerk"); }, deleteDbUser }),
    ).rejects.toThrow("clerk");
    expect(deleteDbUser).not.toHaveBeenCalled();
  });

  it("refuse sans session", async () => {
    await expect(
      deleteAccountWith({ getUser: async () => null, deleteClerkUser: vi.fn(), deleteDbUser: vi.fn() }),
    ).rejects.toThrow("Non connecté");
  });
});

describe("exportMyData", () => {
  it("écrit un événement d'audit et ne renvoie jamais de donnée de décideur", async () => {
    const audit = vi.fn();
    const out = await exportMyDataWith({
      getUser: async () => user,
      audit,
      // Données piégées : même si un chargeur laissait passer des champs de décideur, ils sont retirés.
      loadData: async () => ({
        user: { email: "camille@exemple.fr" },
        contactLookups: [{ siren: "123456789", roleLabel: "Dirigeant·e", emailEnc: "v1:xxx", firstNameEnc: "v1:yyy" }],
        cv: { document: { displayName: "cv.pdf", storageKey: "secret/key" } },
      }),
    });
    expect(audit).toHaveBeenCalledWith("u1");
    const json = JSON.stringify(out);
    expect(json).not.toContain("v1:xxx");
    expect(json).not.toContain("v1:yyy");
    expect(json).not.toContain("secret/key");
    expect(json).toContain("Dirigeant·e");
  });

  it("refuse sans session", async () => {
    await expect(exportMyDataWith({ getUser: async () => null, loadData: vi.fn(), audit: vi.fn() })).rejects.toThrow("Non connecté");
  });
});

describe("stripForbidden", () => {
  it("conserve les dates et retire les clés interdites en profondeur", () => {
    const d = new Date();
    expect(stripForbidden({ a: [{ emailEnc: "x", b: d }] })).toEqual({ a: [{ b: d }] });
  });
});
