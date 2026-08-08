import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getUserId } from "@/lib/auth";
import { anthropic, FOOD_ESTIMATE_MODEL } from "@/lib/anthropic/client";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import {
  exerciseEstimateSchema,
  EXERCISE_ESTIMATE_SYSTEM_PROMPT,
} from "@/lib/anthropic/exerciseEstimateSchema";
import { db } from "@/lib/db";
import { estimateRequests, userProfile, weightLogs } from "@/lib/db/schema";

// See app/api/food/estimate/route.ts for why this branches on ESTIMATION_BACKEND.
const ESTIMATION_BACKEND = process.env.ESTIMATION_BACKEND || "api";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    activityType?: string;
    durationMinutes?: number;
    intensity?: string;
  };

  if (!body.activityType || typeof body.durationMinutes !== "number" || body.durationMinutes <= 0) {
    return NextResponse.json({ error: "activityType and durationMinutes are required" }, { status: 400 });
  }

  const [[profile], [latestWeight]] = await Promise.all([
    db.select().from(userProfile).where(eq(userProfile.userId, userId)),
    db.select().from(weightLogs).where(eq(weightLogs.userId, userId)).orderBy(desc(weightLogs.logDate)).limit(1),
  ]);

  // Fall back to a population-average build when the user hasn't completed the
  // goals survey or logged a weight yet — the estimate is still a draft the
  // user edits before saving, so a reasonable default beats blocking the flow.
  const userStats = {
    weightKg: latestWeight ? Number(latestWeight.weightKg) : 70,
    heightCm: profile?.heightCm ? Number(profile.heightCm) : 170,
    age: profile?.age ?? 30,
    sex: profile?.sex ?? "unknown",
  };

  const input = {
    activityType: body.activityType,
    durationMinutes: body.durationMinutes,
    intensity: body.intensity || "moderate",
    ...userStats,
  };

  if (ESTIMATION_BACKEND === "listener") {
    const [inserted] = await db
      .insert(estimateRequests)
      .values({ userId, kind: "exercise", inputText: JSON.stringify(input) })
      .returning({ id: estimateRequests.id });

    return NextResponse.json({ requestId: inserted.id });
  }

  try {
    const message = await anthropic.messages.parse({
      model: FOOD_ESTIMATE_MODEL,
      max_tokens: 1024,
      system: EXERCISE_ESTIMATE_SYSTEM_PROMPT,
      output_config: { format: zodOutputFormat(exerciseEstimateSchema) },
      messages: [{ role: "user", content: JSON.stringify(input) }],
    });

    if (message.stop_reason === "refusal") {
      return NextResponse.json({ error: "The estimate request was declined." }, { status: 422 });
    }
    if (!message.parsed_output) {
      return NextResponse.json({ error: "Could not parse an estimate from the model response." }, { status: 502 });
    }

    return NextResponse.json({ estimate: message.parsed_output, rawResponse: message });
  } catch (err) {
    console.error("exercise estimate error", err);
    return NextResponse.json({ error: "Failed to generate estimate" }, { status: 500 });
  }
}
