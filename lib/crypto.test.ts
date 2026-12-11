import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { decrypt, encrypt, hashEmail } from "./crypto";

const original = process.env.DATA_ENCRYPTION_KEY;
beforeEach(() => {
  process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});
afterEach(() => {
  process.env.DATA_ENCRYPTION_KEY = original;
});

describe("encrypt / decrypt", () => {
  it("retrouve la valeur d'origine (accents et emoji compris)", () => {
    const value = "prénom.nom+test@exemple.fr · é ☺";
    expect(decrypt(encrypt(value))).toBe(value);
  });

  it("gère la chaîne vide", () => {
    expect(decrypt(encrypt(""))).toBe("");
  });

  it("utilise un nonce différent à chaque appel", () => {
    expect(encrypt("a@b.fr")).not.toBe(encrypt("a@b.fr"));
  });

  it("ne laisse pas la valeur en clair", () => {
    expect(encrypt("secret@exemple.fr")).not.toContain("secret");
  });

  it("refuse une valeur modifiée", () => {
    const payload = encrypt("a@b.fr");
    const buf = Buffer.from(payload.slice(3), "base64");
    buf[14] ^= 1;
    expect(() => decrypt(`v1:${buf.toString("base64")}`)).toThrow();
  });

  it("refuse une autre clé", () => {
    const payload = encrypt("a@b.fr");
    process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    expect(() => decrypt(payload)).toThrow();
  });

  it("refuse un format inconnu ou tronqué", () => {
    expect(() => decrypt("v2:abcd")).toThrow(/inconnu/);
    expect(() => decrypt("v1:abcd")).toThrow(/courte/);
    expect(() => decrypt("n'importe quoi")).toThrow();
  });

  it("refuse une clé absente ou de mauvaise taille", () => {
    delete process.env.DATA_ENCRYPTION_KEY;
    expect(() => encrypt("x")).toThrow(/manquante/);
    process.env.DATA_ENCRYPTION_KEY = randomBytes(16).toString("base64");
    expect(() => encrypt("x")).toThrow(/32 octets/);
  });
});

describe("hashEmail", () => {
  it("est stable et insensible à la casse et aux espaces", () => {
    expect(hashEmail(" Marie@Exemple.fr ")).toBe(hashEmail("marie@exemple.fr"));
  });

  it("dépend de la clé et ne contient pas l'email", () => {
    const a = hashEmail("marie@exemple.fr");
    process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    expect(hashEmail("marie@exemple.fr")).not.toBe(a);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});
