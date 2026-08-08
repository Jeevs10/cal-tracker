import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getUserId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { foodLogs } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";
import { evaluateAchievements } from "@/lib/achievements/evaluate";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    imageBase64,
    mediaType,
    logDate,
    name,
    description,
    servingSize,
    calories,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    sugarG,
    source,
    aiConfidence,
    aiRawResponse,
  } = body as {
    imageBase64?: string;
    mediaType?: string;
    logDate?: string;
    name?: string;
    description?: string;
    servingSize?: string;
    calories: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
    fiberG?: number;
    sugarG?: number;
    source: "ai_estimate" | "ai_edited" | "manual";
    aiConfidence?: string;
    aiRawResponse?: unknown;
  };

  if (typeof calories !== "number") {
    return NextResponse.json({ error: "calories is required" }, { status: 400 });
  }

  let photoPath: string | null = null;

  if (imageBase64 && mediaType) {
    const ext = mediaType.split("/")[1] || "jpg";
    const path = `${userId}/${randomUUID()}.${ext}`;
    const supabase = await createClient();

    const { error: uploadError } = await supabase.storage
      .from("food-photos")
      .upload(path, Buffer.from(imageBase64, "base64"), { contentType: mediaType, upsert: false });

    if (uploadError) {
      console.error("photo upload error", uploadError);
      return NextResponse.json({ error: "Failed to upload photo" }, { status: 500 });
    }

    photoPath = path;
  }

  const [inserted] = await db
    .insert(foodLogs)
    .values({
      userId,
      logDate: logDate || todayISO(),
      name: name || null,
      description: description || null,
      photoPath,
      servingSize: servingSize || null,
      calories: String(calories),
      proteinG: proteinG != null ? String(proteinG) : null,
      carbsG: carbsG != null ? String(carbsG) : null,
      fatG: fatG != null ? String(fatG) : null,
      fiberG: fiberG != null ? String(fiberG) : null,
      sugarG: sugarG != null ? String(sugarG) : null,
      source,
      aiConfidence: aiConfidence || null,
      aiRawResponse: aiRawResponse ?? null,
    })
    .returning();

  const newAchievements = [
    ...(await evaluateAchievements(userId, inserted.logDate, "food_logged")),
    ...(await evaluateAchievements(userId, inserted.logDate, "calorie_goal")),
  ];

  return NextResponse.json({ log: inserted, newAchievements });
}
