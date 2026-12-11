import { describe, expect, it } from "vitest";
import { computeContactExpiry } from "./retention";

describe("computeContactExpiry", () => {
  const from = new Date("2026-01-31T10:00:00Z");
  it("30 jours si l'adresse n'est pas utilisée", () => {
    expect(computeContactExpiry(from, false).toISOString()).toBe("2026-03-02T10:00:00.000Z");
  });
  it("6 mois si l'adresse a été utilisée", () => {
    expect(computeContactExpiry(new Date("2026-03-15T10:00:00Z"), true).toISOString()).toBe("2026-09-15T10:00:00.000Z");
  });
  it("ne modifie pas la date d'origine", () => {
    computeContactExpiry(from, true);
    expect(from.toISOString()).toBe("2026-01-31T10:00:00.000Z");
  });
});
