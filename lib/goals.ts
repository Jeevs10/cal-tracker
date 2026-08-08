import { and, desc, eq, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { dailyGoals } from "@/lib/db/schema";

/** The goal in effect for a given date: the most recent row with effective_date <= date. */
export async function getActiveGoal(userId: string, date: string) {
  const [goal] = await db
    .select()
    .from(dailyGoals)
    .where(and(eq(dailyGoals.userId, userId), lte(dailyGoals.effectiveDate, date)))
    .orderBy(desc(dailyGoals.effectiveDate))
    .limit(1);

  return goal ?? null;
}
