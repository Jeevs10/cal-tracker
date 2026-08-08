import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getUserId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { foodLogs } from "@/lib/db/schema";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const body = await request.json();
  const { name, servingSize, calories, proteinG, carbsG, fatG, fiberG, sugarG } = body as {
    name?: string;
    servingSize?: string;
    calories?: number;
    proteinG?: number;
    carbsG?: number;
    fatG?: number;
    fiberG?: number;
    sugarG?: number;
  };

  const [updated] = await db
    .update(foodLogs)
    .set({
      name: name ?? undefined,
      servingSize: servingSize ?? undefined,
      calories: calories != null ? String(calories) : undefined,
      proteinG: proteinG != null ? String(proteinG) : undefined,
      carbsG: carbsG != null ? String(carbsG) : undefined,
      fatG: fatG != null ? String(fatG) : undefined,
      fiberG: fiberG != null ? String(fiberG) : undefined,
      sugarG: sugarG != null ? String(sugarG) : undefined,
      source: "ai_edited",
      updatedAt: new Date(),
    })
    .where(and(eq(foodLogs.id, id), eq(foodLogs.userId, userId)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ log: updated });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const [deleted] = await db
    .delete(foodLogs)
    .where(and(eq(foodLogs.id, id), eq(foodLogs.userId, userId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (deleted.photoPath) {
    const supabase = await createClient();
    await supabase.storage.from("food-photos").remove([deleted.photoPath]);
  }

  return NextResponse.json({ ok: true });
}
