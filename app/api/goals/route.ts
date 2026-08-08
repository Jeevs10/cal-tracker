import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailyGoals } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    calorieTarget?: number;
    proteinTargetG?: number;
    carbsTargetG?: number;
    fatTargetG?: number;
    waterTargetMl?: number;
    exerciseMinutesTarget?: number;
  };

  const effectiveDate = todayISO();
  const values = {
    calorieTarget: body.calorieTarget != null ? String(body.calorieTarget) : null,
    proteinTargetG: body.proteinTargetG != null ? String(body.proteinTargetG) : null,
    carbsTargetG: body.carbsTargetG != null ? String(body.carbsTargetG) : null,
    fatTargetG: body.fatTargetG != null ? String(body.fatTargetG) : null,
    waterTargetMl: body.waterTargetMl ?? null,
    exerciseMinutesTarget: body.exerciseMinutesTarget ?? null,
  };

  const [upserted] = await db
    .insert(dailyGoals)
    .values({ userId, effectiveDate, ...values })
    .onConflictDoUpdate({
      target: [dailyGoals.userId, dailyGoals.effectiveDate],
      set: values,
    })
    .returning();

  return NextResponse.json({ goal: upserted });
}
