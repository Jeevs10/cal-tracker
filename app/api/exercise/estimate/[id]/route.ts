import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { estimateRequests } from "@/lib/db/schema";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const [row] = await db
    .select()
    .from(estimateRequests)
    .where(and(eq(estimateRequests.id, id), eq(estimateRequests.userId, userId)));

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (row.status === "done") {
    return NextResponse.json({ status: "done", estimate: row.result, rawResponse: row.result });
  }
  if (row.status === "error") {
    return NextResponse.json({ status: "error", error: row.error || "Estimate failed" });
  }
  return NextResponse.json({ status: row.status });
}
