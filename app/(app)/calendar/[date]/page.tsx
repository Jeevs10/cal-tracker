import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { foodLogs, waterLogs, exerciseLogs, weightLogs } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { getSignedPhotoUrls } from "@/lib/supabase/photos";
import { formatDateLong } from "@/lib/date";
import { kgToLbs, mlToFlOz } from "@/lib/units";
import { FoodEntryCard } from "@/components/FoodEntryCard";

export default async function CalendarDayPage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const userId = await requireUserId();
  const { date } = await params;

  const [entries, waterEntries, exerciseEntries, weightEntry] = await Promise.all([
    db.select().from(foodLogs).where(and(eq(foodLogs.userId, userId), eq(foodLogs.logDate, date))),
    db.select().from(waterLogs).where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, date))),
    db.select().from(exerciseLogs).where(and(eq(exerciseLogs.userId, userId), eq(exerciseLogs.logDate, date))),
    db.select().from(weightLogs).where(and(eq(weightLogs.userId, userId), eq(weightLogs.logDate, date))),
  ]);

  const photoUrls = await getSignedPhotoUrls(entries.map((e) => e.photoPath));
  const totalCalories = entries.reduce((sum, e) => sum + Number(e.calories), 0);
  const totalWaterMl = waterEntries.reduce((sum, e) => sum + e.amountMl, 0);
  const totalExerciseMinutes = exerciseEntries.reduce((sum, e) => sum + e.durationMinutes, 0);

  return (
    <div className="px-4 pt-6">
      <div className="mb-4 flex items-center gap-3">
        <Link href="/calendar" className="clay-btn flex h-9 w-9 items-center justify-center rounded-full bg-card text-lg font-bold text-foreground">
          ‹
        </Link>
        <h1 className="font-display text-2xl font-bold text-foreground">{formatDateLong(date)}</h1>
      </div>

      <div className="clay-card mb-4 p-5">
        <p className="text-sm font-bold text-muted-foreground">Total calories</p>
        <p className="font-display text-3xl font-bold text-primary">{Math.round(totalCalories)}</p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3 text-center">
        <div className="clay-card p-3">
          <p className="text-xs font-bold text-muted-foreground">💧 Water</p>
          <p className="font-bold text-water">{mlToFlOz(totalWaterMl).toFixed(1)} fl oz</p>
        </div>
        <div className="clay-card p-3">
          <p className="text-xs font-bold text-muted-foreground">🏃 Exercise</p>
          <p className="font-bold text-accent">{totalExerciseMinutes} min</p>
        </div>
        <div className="clay-card p-3">
          <p className="text-xs font-bold text-muted-foreground">⚖️ Weight</p>
          <p className="font-bold text-primary">
            {weightEntry[0] ? `${kgToLbs(Number(weightEntry[0].weightKg)).toFixed(1)} lbs` : "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {entries.length === 0 && (
          <p className="clay-card p-6 text-center text-sm font-semibold text-muted-foreground">
            Nothing logged this day.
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
