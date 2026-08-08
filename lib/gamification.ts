import { eq, count } from "drizzle-orm";
import { db } from "@/lib/db";
import { foodLogs, waterLogs, exerciseLogs, weightLogs, streaks } from "@/lib/db/schema";
import type { CompanionMood } from "@/components/CompanionMascot";

export type LevelInfo = {
  level: number;
  title: string;
  xp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
};

const LEVEL_TITLES = [
  "New Friend",
  "Little Buddy",
  "Good Companion",
  "Trusted Companion",
  "Best Friend",
  "Loyal Companion",
  "Legendary Companion",
];

/** XP required to reach level N+1 from level N (cumulative curve). */
function xpForLevel(level: number): number {
  return Math.round(120 * Math.pow(level, 1.5));
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1;
  let cumulative = 0;

  while (true) {
    const needed = xpForLevel(level);
    if (cumulative + needed > xp) break;
    cumulative += needed;
    level += 1;
  }

  const xpForNextLevel = xpForLevel(level);
  const xpIntoLevel = xp - cumulative;
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    xp,
    xpIntoLevel,
    xpForNextLevel,
    progressPct: Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100)),
  };
}

export async function getLevelInfo(userId: string): Promise<LevelInfo> {
  const [[foodCount], [waterCount], [exerciseCount], [weightCount], streakRows] = await Promise.all([
    db.select({ n: count() }).from(foodLogs).where(eq(foodLogs.userId, userId)),
    db.select({ n: count() }).from(waterLogs).where(eq(waterLogs.userId, userId)),
    db.select({ n: count() }).from(exerciseLogs).where(eq(exerciseLogs.userId, userId)),
    db.select({ n: count() }).from(weightLogs).where(eq(weightLogs.userId, userId)),
    db.select().from(streaks).where(eq(streaks.userId, userId)),
  ]);

  const streakBonus = streakRows.reduce((sum, s) => sum + s.longestCount * 5, 0);

  const xp =
    foodCount.n * 10 + waterCount.n * 2 + exerciseCount.n * 15 + weightCount.n * 5 + streakBonus;

  return levelFromXp(xp);
}

export function moodFromTodayActivity(
  loggedFood: boolean,
  loggedWater: boolean,
  loggedExercise: boolean
): CompanionMood {
  const count = [loggedFood, loggedWater, loggedExercise].filter(Boolean).length;
  if (count === 0) return "hungry";
  if (count <= 1) return "neutral";
  if (count === 2) return "happy";
  return "excited";
}
