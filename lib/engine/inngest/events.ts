import type { FetchJob } from "../pipeline/discover";

/** La fenêtre de 10 minutes permet de redemander après un échec ; le bail en base fait le reste. */
export const fetchEvents = (jobs: readonly FetchJob[], now = Date.now()) =>
  jobs.map((job) => ({
    name: "unit/fetch.requested",
    data: { ...job, dedupeId: `${job.unitKey}:${job.cursor ?? job.page ?? "start"}:${Math.floor(now / 600_000)}` },
  }));

export const enrichEvents = (sirens: readonly string[], day: string) =>
  [...new Set(sirens)].map((siren) => ({ name: "company/enrich.requested", data: { siren, dedupeId: `${siren}:${day}` } }));
