import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { exerciseLogs } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { ExerciseLogForm } from "@/components/ExerciseLogForm";
import { DeleteLogButton } from "@/components/DeleteLogButton";

export default async function ExercisePage() {
  const userId = await requireUserId();

  const entries = await db
    .select()
    .from(exerciseLogs)
    .where(eq(exerciseLogs.userId, userId))
    .orderBy(desc(exerciseLogs.logDate), desc(exerciseLogs.loggedAt))
    .limit(30);

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">🏃 Exercise</h1>

      <ExerciseLogForm />

      <div className="mt-6 flex flex-col gap-2">
        {entries.map((entry) => (
          <div key={entry.id} className="clay-card flex items-center justify-between p-4">
            <div>
              <p className="font-bold capitalize text-foreground">{entry.activityType}</p>
              <p className="text-sm font-semibold text-muted-foreground">
                {entry.logDate} · {entry.durationMinutes} min
                {entry.caloriesBurned ? ` · ${Math.round(Number(entry.caloriesBurned))} cal` : ""}
              </p>
            </div>
            <DeleteLogButton endpoint="/api/exercise" id={entry.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
