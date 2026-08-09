import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { foodLogs, waterLogs, exerciseLogs, streaks } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { getActiveGoal } from "@/lib/goals";
import { getLevelInfo, moodFromTodayActivity } from "@/lib/gamification";
import { getOrCreateProfile } from "@/lib/profile";
import { getSignedPhotoUrls } from "@/lib/supabase/photos";
import { todayISO, formatDateLong } from "@/lib/date";
import { mlToFlOz } from "@/lib/units";
import { SignOutButton } from "@/components/SignOutButton";
import { FoodEntryCard } from "@/components/FoodEntryCard";
import { ProgressRing } from "@/components/ProgressRing";
import { CompanionMascot } from "@/components/CompanionMascot";
import { BiomeScene } from "@/components/BiomeScene";
import { LevelBar } from "@/components/LevelBar";
import { RenameCompanion } from "@/components/RenameCompanion";
import { BIOMES } from "@/lib/biomes";
import { getCompanionName, type CompanionSpecies } from "@/lib/companions";
import Link from "next/link";

const STREAK_LABELS: Record<string, string> = {
  food_logged: "Feeding",
  water_goal: "Hydration",
  exercise_goal: "Playtime",
  calorie_goal: "Balanced diet",
  weight_logged: "Weigh-ins",
};

function moodCaption(name: string, mood: string): string {
  switch (mood) {
    case "hungry":
      return `${name}'s tummy is rumbling — log a meal!`;
    case "neutral":
      return `${name} is up and about. Keep going!`;
    case "happy":
      return `${name} is having a great day!`;
    case "excited":
    default:
      return `${name} is thriving today! 🎉`;
  }
}

export default async function TodayPage() {
  const userId = await requireUserId();
  const date = todayISO();

  const [entries, waterEntries, exerciseEntries, goal, streakRows, level, profile] = await Promise.all([
    db.select().from(foodLogs).where(and(eq(foodLogs.userId, userId), eq(foodLogs.logDate, date))),
    db.select().from(waterLogs).where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, date))),
    db.select().from(exerciseLogs).where(and(eq(exerciseLogs.userId, userId), eq(exerciseLogs.logDate, date))),
    getActiveGoal(userId, date),
    db.select().from(streaks).where(eq(streaks.userId, userId)),
    getLevelInfo(userId),
    getOrCreateProfile(userId),
  ]);
  const species = (profile?.activeCompanion ?? "corgi") as CompanionSpecies;
  const companionName = getCompanionName(profile?.companionNames, species);

  const photoUrls = await getSignedPhotoUrls(entries.map((e) => e.photoPath));
  const totalCalories = entries.reduce((sum, e) => sum + Number(e.calories), 0);
  const totalWaterMl = waterEntries.reduce((sum, e) => sum + e.amountMl, 0);
  const totalExerciseMinutes = exerciseEntries.reduce((sum, e) => sum + e.durationMinutes, 0);
  const activeStreaks = streakRows.filter((s) => s.currentCount > 0);

  const mood = moodFromTodayActivity(entries.length > 0, waterEntries.length > 0, exerciseEntries.length > 0);

  return (
    <div className="px-4 pt-6">
      <header className="mb-3 flex items-center justify-between">
        <div>
          <RenameCompanion species={species} name={companionName} />
          <p className="text-xs font-semibold text-muted-foreground">{formatDateLong(date)}</p>
        </div>
        <SignOutButton />
      </header>

      <div className="clay-card relative -mx-4 mb-4 h-[62dvh] overflow-hidden rounded-none sm:mx-0 sm:rounded-[2rem]">
        <BiomeScene species={species} />
        <Link href="/companion" className="absolute inset-0" aria-label={`View companions — ${companionName} is a ${species}`} />

        <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-4">
          <p className="pointer-events-auto inline-block w-fit rounded-full bg-card/85 px-2 py-0.5 text-xs font-semibold text-foreground backdrop-blur-sm">
            📍 {BIOMES[species].name}
          </p>

          <div className="relative flex-1">
            <CompanionMascot species={species} mood={mood} fill className="drop-shadow-xl" />
          </div>

          <div className="flex flex-col gap-3">
            <div className="pointer-events-auto rounded-2xl bg-card/90 p-3 backdrop-blur-sm">
              <p className="mb-2 text-sm font-semibold text-foreground">{moodCaption(companionName, mood)}</p>
              <LevelBar level={level} />
            </div>

            <div className="pointer-events-auto grid grid-cols-4 gap-2">
              <Link href="/log/food" className="clay-btn flex flex-col items-center gap-0.5 rounded-2xl bg-card/90 py-3 text-center backdrop-blur-sm">
                <span className="text-xl">📸</span>
                <span className="text-[11px] font-bold text-foreground">Food</span>
              </Link>
              <Link href="/water" className="clay-btn flex flex-col items-center gap-0.5 rounded-2xl bg-card/90 py-3 text-center backdrop-blur-sm">
                <span className="text-xl">💧</span>
                <span className="text-[11px] font-bold text-water">{Math.round(mlToFlOz(totalWaterMl))} fl oz</span>
              </Link>
              <Link href="/exercise" className="clay-btn flex flex-col items-center gap-0.5 rounded-2xl bg-card/90 py-3 text-center backdrop-blur-sm">
                <span className="text-xl">🎾</span>
                <span className="text-[11px] font-bold text-accent">{totalExerciseMinutes}min</span>
              </Link>
              <Link href="/weight" className="clay-btn flex flex-col items-center gap-0.5 rounded-2xl bg-card/90 py-3 text-center backdrop-blur-sm">
                <span className="text-xl">⚖️</span>
                <span className="text-[11px] font-bold text-primary">Weigh in</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {activeStreaks.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {activeStreaks.map((s, i) => (
            <Link
              key={s.metric}
              href="/achievements"
              className="animate-pop-in clay-btn flex items-center gap-1 rounded-full bg-fun px-3 py-1.5 text-xs font-bold text-fun-foreground"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="animate-flicker inline-block">🔥</span> {STREAK_LABELS[s.metric] || s.metric}{" "}
              {s.currentCount}d
            </Link>
          ))}
        </div>
      )}

      <div className="clay-card mb-6 flex items-center justify-around p-5">
        <ProgressRing
          value={totalCalories}
          target={goal?.calorieTarget ? Number(goal.calorieTarget) : 0}
          label="Calories"
          sublabel={goal?.calorieTarget ? `/ ${Math.round(Number(goal.calorieTarget))}` : undefined}
          color="var(--color-primary)"
        />
        <ProgressRing
          value={Math.round(mlToFlOz(totalWaterMl))}
          target={goal?.waterTargetMl ? Math.round(mlToFlOz(goal.waterTargetMl)) : 0}
          label="Water (fl oz)"
          sublabel={goal?.waterTargetMl ? `/ ${Math.round(mlToFlOz(goal.waterTargetMl))}` : undefined}
          color="var(--color-water)"
        />
        <ProgressRing
          value={totalExerciseMinutes}
          target={goal?.exerciseMinutesTarget ?? 0}
          label="Exercise (min)"
          sublabel={goal?.exerciseMinutesTarget ? `/ ${goal.exerciseMinutesTarget}` : undefined}
          color="var(--color-accent)"
        />
      </div>

      {!goal && (
        <p className="clay-card mb-6 p-4 text-center text-sm font-semibold text-muted-foreground">
          <Link href="/goals" className="font-bold text-primary underline">
            Set your daily goals 🎯
          </Link>{" "}
          to start filling up those rings.
        </p>
      )}

      <div className="flex flex-col gap-3">
        {entries.length === 0 && (
          <p className="clay-card p-6 text-center text-sm font-semibold text-muted-foreground">
            {companionName} hasn&apos;t eaten yet today.{" "}
            <Link href="/log/food" className="font-bold text-primary underline">
              Feed {companionName} 📸
            </Link>
          </p>
        )}
        {entries.map((entry) => (
          <FoodEntryCard
            key={entry.id}
            entry={{
              id: entry.id,
              name: entry.name,
              servingSize: entry.servingSize,
              calories: entry.calories,
              proteinG: entry.proteinG,
              carbsG: entry.carbsG,
              fatG: entry.fatG,
              photoUrl: entry.photoPath ? photoUrls.get(entry.photoPath) ?? null : null,
            }}
          />
        ))}
      </div>
    </div>
  );
}
