import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Le script de vérification ne doit jamais partir sur le réseau sans demande explicite.
describe("scripts/engine/verify.mjs", () => {
  it.each(["sirene", "lba", "lbb-token", "lbb-page"])("%s sans --live n'appelle rien", (check) => {
    expect(execFileSync("node", ["scripts/engine/verify.mjs", check], { encoding: "utf8" })).toContain("Relance avec --live");
  });
});
