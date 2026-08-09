import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { waterLogs } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { todayISO } from "@/lib/date";
import { getOrCreateProfile } from "@/lib/profile";
import { mlToFlOz } from "@/lib/units";
import { WaterQuickAdd } from "@/components/WaterQuickAdd";
import { DeleteLogButton } from "@/components/DeleteLogButton";

function isValidAmounts(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((v) => typeof v === "number" && Number.isFinite(v) && v > 0)
  );
}

export default async function WaterPage() {
  const userId = await requireUserId();
  const date = todayISO();

  const [entries, profile] = await Promise.all([
    db
      .select()
      .from(waterLogs)
      .where(and(eq(waterLogs.userId, userId), eq(waterLogs.logDate, date)))
      .orderBy(desc(waterLogs.loggedAt)),
    getOrCreateProfile(userId),
  ]);

  const quickAmounts: [number, number] = isValidAmounts(profile?.waterQuickAmounts)
    ? profile.waterQuickAmounts
    : [237, 473]; // ~8 fl oz / 16 fl oz

  const total = entries.reduce((sum, e) => sum + e.amountMl, 0);

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">💧 Water</h1>

      <div className="clay-card mb-4 p-5">
        <p className="text-sm font-bold text-muted-foreground">Today</p>
        <p className="font-display text-3xl font-bold text-water">{mlToFlOz(total).toFixed(1)} fl oz</p>
      </div>

      <WaterQuickAdd quickAmounts={quickAmounts} />

      <div className="mt-6 flex flex-col gap-2">
        {entries.map((entry) => (
          <div key={entry.id} className="clay-card flex items-center justify-between p-3">
            <span className="font-bold text-foreground">{mlToFlOz(entry.amountMl).toFixed(1)} fl oz</span>
            <DeleteLogButton endpoint="/api/water" id={entry.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
