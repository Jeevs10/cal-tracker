import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { weightLogs } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { kgToLbs } from "@/lib/units";
import { WeightChart } from "@/components/WeightChart";
import { WeightLogForm } from "@/components/WeightLogForm";

export default async function WeightPage() {
  const userId = await requireUserId();

  const logs = await db
    .select()
    .from(weightLogs)
    .where(eq(weightLogs.userId, userId))
    .orderBy(asc(weightLogs.logDate));

  const chartData = logs.map((l) => ({ date: l.logDate, lbs: kgToLbs(Number(l.weightKg)) }));
  const latest = logs[logs.length - 1];
  const todayLbs = latest ? Math.round(kgToLbs(Number(latest.weightKg)) * 10) / 10 : undefined;

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">⚖️ Weight</h1>

      <div className="mb-4">
        <WeightLogForm defaultLbs={todayLbs} />
      </div>

      <WeightChart data={chartData} />

      <div className="mt-6 flex flex-col gap-2">
        {[...logs].reverse().map((log) => (
          <div key={log.id} className="clay-card flex items-center justify-between p-3">
            <span className="text-sm font-semibold text-muted-foreground">{log.logDate}</span>
            <span className="font-bold text-foreground">{kgToLbs(Number(log.weightKg)).toFixed(1)} lbs</span>
          </div>
        ))}
      </div>
    </div>
  );
}
