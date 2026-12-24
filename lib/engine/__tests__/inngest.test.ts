import { describe, expect, it } from "vitest";
import { fetchEvents } from "../inngest/events";
import { functions } from "../inngest/functions";

const opts = (id: string) => functions.find((f) => f.opts.id === id)!.opts;

describe("orchestration Inngest", () => {
  it.each([["sirene", 25, "1m"], ["lbb", 1, "1s"], ["lba", 50, "1m"]])("fetch-unit-%s : une exécution par unité, throttle, idempotence", (s, limit, period) => {
    expect(opts(`fetch-unit-${s}`)).toMatchObject({
      concurrency: [{ key: "event.data.unitKey", limit: 1 }], throttle: { limit, period }, idempotency: "event.data.dedupeId",
    });
  });
  it("déclare les crons de rafraîchissement et de purge", () => {
    expect(opts("refresh-active").triggers).toEqual([{ cron: "0 2 * * *" }]);
    expect(opts("purge-engine").triggers).toEqual([{ cron: "0 4 * * *" }]);
  });
  it("un même curseur donne la même clé d'idempotence, le suivant une autre", () => {
    const job = { unitKey: "k", source: "sirene" as const, cursor: "c1" };
    expect(fetchEvents([job], 0)[0].data.dedupeId).toBe(fetchEvents([job], 1)[0].data.dedupeId);
    expect(fetchEvents([{ ...job, cursor: "c2" }], 0)[0].data.dedupeId).not.toBe(fetchEvents([job], 0)[0].data.dedupeId);
  });
});
