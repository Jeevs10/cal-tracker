import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * The Drizzle connection talks to Postgres directly (not through PostgREST),
 * so it never carries the Supabase JWT that RLS's `auth.uid()` reads from.
 * RLS still guards the tables as defense-in-depth, but every server-side
 * query in this app must filter by this id explicitly.
 */
export async function requireUserId(): Promise<string> {
  const userId = await getUserId();

  if (!userId) {
    redirect("/login");
  }

  return userId;
}

/** For API routes — returns null instead of redirecting so the caller can respond with 401 JSON. */
export async function getUserId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user?.id ?? null;
}
