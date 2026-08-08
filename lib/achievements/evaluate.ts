import { and, count, desc, eq, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { foodLogs, waterLogs, exerciseLogs, streaks, userAchievements } from "@/lib/db/schema";
import { getActiveGoal } from "@/lib/goals";
import { daysBetween, previousDayISO } from "@/lib/date";
import { ACHIEVEMENT_DEFINITIONS, type AchievementDefinition } from "@/lib/achievements/definitions";

export type StreakMetric = "food_logged" | "water_goal" | "exercise_goal" | "calorie_goal" | "weight_logged";

export type UnlockedAchievement = AchievementDefinition;

/**
 * Called synchronously after a write to food_logs/water_logs/exercise_logs/weight_logs.
 * Recomputes whether `metric` was satisfied on `logDate`, advances the streak counter,
 * and unlocks any achievement definitions whose criteria are now met.
 */
export async function evaluateAchievements(
  userId: string,
  logDate: string,
  metric: StreakMetric
): Promise<UnlockedAchievement[]> {
  const unlocked: UnlockedAchievement[] = [];

  const met = await isMetricMetOnDate(userId, logDate, metric);
  if (met) {
    const streakCount = await advanceStreak(userId, metric, logDate);
    unlocked.push(...(await unlockStreakAchievements(userId, metric, streakCount)));
  }

  if (metric === "food_logged") {
    unlocked.push(...(await unlockCountAchievements(userId, "food_logged")));
    unlocked.push(...(await unlockGapReturnAchievements(userId, logDate)));
  }

  return unlocked;
}

async function isMetricMetOnDate(userId: string, logDate: string, metric: StreakMetric): Promise<boolean> {
  switch (metric) {
    case "food_logged":
    case "weight_logged":
      // Called right after an insert for this date, so the activity already happened.
      return true;
    case "water_goal": {
      const goal = await getActiveGoal(userId, logDate);
      if (!goal?.waterTargetMl) return false;
      const rows = await db
        .select()
        .from(waterLogs)
        .where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, logDate)));
      const total = rows.reduce((sum, r) => sum + r.amountMl, 0);
      return total >= goal.waterTargetMl;
    }
    case "exercise_goal": {
      const goal = await getActiveGoal(userId, logDate);
      if (!goal?.exerciseMinutesTarget) return false;
      const rows = await db
        .select()
        .from(exerciseLogs)
        .where(and(eq(exerciseLogs.userId, userId), eq(exerciseLogs.logDate, logDate)));
      const total = rows.reduce((sum, r) => sum + r.durationMinutes, 0);
      return total >= goal.exerciseMinutesTarget;
    }
    case "calorie_goal": {
      const goal = await getActiveGoal(userId, logDate);
      if (!goal?.calorieTarget) return false;
      const rows = await db
        .select()
        .from(foodLogs)
        .where(and(eq(foodLogs.userId, userId), eq(foodLogs.logDate, logDate)));
      const total = rows.reduce((sum, r) => sum + Number(r.calories), 0);
      // "Staying within" the goal, not exceeding it — with a little headroom, and only
      // counted once the user has actually logged something.
      return total > 0 && total <= Number(goal.calorieTarget) * 1.05;
    }
  }
}

async function advanceStreak(userId: string, metric: StreakMetric, logDate: string): Promise<number> {
  const [existing] = await db
    .select()
    .from(streaks)
    .where(and(eq(streaks.userId, userId), eq(streaks.metric, metric)));

  if (existing?.lastCountedDate === logDate) {
    return existing.currentCount;
  }

  const isConsecutive = existing?.lastCountedDate === previousDayISO(logDate);
  const nextCount = isConsecutive ? existing.currentCount + 1 : 1;
  const longest = Math.max(nextCount, existing?.longestCount ?? 0);

  if (existing) {
    await db
      .update(streaks)
      .set({ currentCount: nextCount, longestCount: longest, lastCountedDate: logDate })
      .where(eq(streaks.id, existing.id));
  } else {
    await db.insert(streaks).values({
      userId,
      metric,
      currentCount: nextCount,
      longestCount: longest,
      lastCountedDate: logDate,
    });
  }

  return nextCount;
}

async function unlockStreakAchievements(
  userId: string,
  metric: StreakMetric,
  streakCount: number
): Promise<UnlockedAchievement[]> {
  const candidates = ACHIEVEMENT_DEFINITIONS.filter(
    (def) => def.criteria.type === "streak" && def.criteria.metric === metric && def.criteria.days <= streakCount
  );
  return unlockIfNew(userId, candidates, { streakCount });
}

async function unlockCountAchievements(userId: string, metric: string): Promise<UnlockedAchievement[]> {
  const [{ total }] = await db
    .select({ total: count() })
    .from(foodLogs)
    .where(eq(foodLogs.userId, userId));

  const candidates = ACHIEVEMENT_DEFINITIONS.filter(
    (def) => def.criteria.type === "count" && def.criteria.metric === metric && def.criteria.count <= total
  );
  return unlockIfNew(userId, candidates, { total });
}

async function unlockGapReturnAchievements(userId: string, logDate: string): Promise<UnlockedAchievement[]> {
  const [previous] = await db
    .selectDistinct({ logDate: foodLogs.logDate })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), lt(foodLogs.logDate, logDate)))
    .orderBy(desc(foodLogs.logDate))
    .limit(1);

  if (!previous) return [];
  const gap = daysBetween(previous.logDate, logDate);

  const candidates = ACHIEVEMENT_DEFINITIONS.filter(
    (def) => def.criteria.type === "gap_return" && def.criteria.gapDays <= gap
  );
  return unlockIfNew(userId, candidates, { gapDays: gap });
}

async function unlockIfNew(
  userId: string,
  candidates: AchievementDefinition[],
  context: Record<string, unknown>
): Promise<UnlockedAchievement[]> {
  if (candidates.length === 0) return [];

  const existingIds = new Set(
    (
      await db
        .select({ achievementId: userAchievements.achievementId })
        .from(userAchievements)
        .where(eq(userAchievements.userId, userId))
    ).map((r) => r.achievementId)
  );

  const toUnlock = candidates.filter((def) => !existingIds.has(def.id));
  if (toUnlock.length === 0) return [];

  await db
    .insert(userAchievements)
    .values(toUnlock.map((def) => ({ userId, achievementId: def.id, context })))
    .onConflictDoNothing();

  return toUnlock;
}
