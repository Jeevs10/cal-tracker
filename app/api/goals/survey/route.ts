import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailyGoals, userProfile, weightLogs } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";
import { computeSuggestedGoals, type ActivityLevel, type GoalType, type Sex } from "@/lib/goalCalculator";
import { evaluateAchievements } from "@/lib/achievements/evaluate";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    weightKg?: number;
    heightCm?: number;
    age?: number;
    sex?: Sex;
    activityLevel?: ActivityLevel;
    goalType?: GoalType;
  };

  if (
    typeof body.weightKg !== "number" ||
    body.weightKg <= 0 ||
    typeof body.heightCm !== "number" ||
    body.heightCm <= 0 ||
    typeof body.age !== "number" ||
    body.age <= 0 ||
    (body.sex !== "male" && body.sex !== "female") ||
    !body.activityLevel ||
    !body.goalType
  ) {
    return NextResponse.json({ error: "Missing or invalid survey fields" }, { status: 400 });
  }

  const { weightKg, heightCm, age, sex, activityLevel, goalType } = body;
  const logDate = todayISO();

  await db
    .insert(weightLogs)
    .values({ userId, logDate, weightKg: String(weightKg) })
    .onConflictDoUpdate({
      target: [weightLogs.userId, weightLogs.logDate],
      set: { weightKg: String(weightKg) },
    });

  await db
    .insert(userProfile)
    .values({
      userId,
      heightCm: String(heightCm),
      age,
      sex,
      activityLevel,
      goalType,
      surveyCompletedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: {
        heightCm: String(heightCm),
        age,
        sex,
        activityLevel,
        goalType,
        surveyCompletedAt: new Date(),
        updatedAt: new Date(),
      },
    });

  const suggested = computeSuggestedGoals({ weightKg, heightCm, age, sex, activityLevel, goalType });

  const goalValues = {
    calorieTarget: String(suggested.calorieTarget),
    proteinTargetG: String(suggested.proteinTargetG),
    carbsTargetG: String(suggested.carbsTargetG),
    fatTargetG: String(suggested.fatTargetG),
    waterTargetMl: suggested.waterTargetMl,
    exerciseMinutesTarget: suggested.exerciseMinutesTarget,
  };

  const [goal] = await db
    .insert(dailyGoals)
    .values({ userId, effectiveDate: logDate, ...goalValues })
    .onConflictDoUpdate({
      target: [dailyGoals.userId, dailyGoals.effectiveDate],
      set: goalValues,
    })
    .returning();

  const newAchievements = await evaluateAchievements(userId, logDate, "weight_logged");

  return NextResponse.json({ goal, suggested, newAchievements });
}
