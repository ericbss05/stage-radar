import { and, eq, sql } from "drizzle-orm";
import { providerUsage } from "@/db/schema";
import { BUDGETS, type PaidProvider } from "./config";
import type { Db } from "./store/db";

export class BudgetExceededError extends Error {
  constructor(readonly provider: PaidProvider) {
    super(`Budget atteint pour ${provider}.`);
    this.name = "BudgetExceededError";
  }
}

export type Budgets = Record<PaidProvider, { day: number; month: number }>;

/** À appeler AVANT chaque appel payant. L'incrément conditionnel est atomique : pas de dépassement en parallèle. */
export async function spend(db: Db, provider: PaidProvider, units: number, now = new Date(), budgets: Budgets = BUDGETS): Promise<void> {
  const iso = now.toISOString();
  const caps = [[iso.slice(0, 10), budgets[provider].day], [iso.slice(0, 7), budgets[provider].month]] as const;
  const done: string[] = [];
  for (const [period, cap] of caps) {
    const rows = units > cap ? [] : await db
      .insert(providerUsage)
      .values({ provider, period, used: units })
      .onConflictDoUpdate({
        target: [providerUsage.provider, providerUsage.period],
        set: { used: sql`${providerUsage.used} + ${units}`, updatedAt: now },
        setWhere: sql`${providerUsage.used} + ${units} <= ${cap}`,
      })
      .returning({ used: providerUsage.used });
    if (!rows.length) {
      for (const p of done)
        await db.update(providerUsage).set({ used: sql`${providerUsage.used} - ${units}` }).where(and(eq(providerUsage.provider, provider), eq(providerUsage.period, p)));
      throw new BudgetExceededError(provider);
    }
    done.push(period);
  }
}
