import { createClient } from "@/lib/supabase/server";

const SIGNED_URL_TTL_SECONDS = 60 * 5;

export async function getSignedPhotoUrls(paths: (string | null)[]): Promise<Map<string, string>> {
  const realPaths = paths.filter((p): p is string => Boolean(p));
  if (realPaths.length === 0) return new Map();

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("food-photos")
    .createSignedUrls(realPaths, SIGNED_URL_TTL_SECONDS);

  if (error || !data) return new Map();

  const map = new Map<string, string>();
  for (const item of data) {
    if (item.signedUrl && item.path) map.set(item.path, item.signedUrl);
  }
  return map;
}
