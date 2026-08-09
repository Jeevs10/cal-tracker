/**
 * Local dev/testing backend for food-photo estimation. Polls the
 * `estimate_requests` table for pending photos and processes them with the
 * headless Claude Code CLI (`claude -p`), which bills against your Claude
 * Code login (Pro/Max plan usage) instead of a metered ANTHROPIC_API_KEY.
 *
 * Only used when ESTIMATION_BACKEND=listener in .env.local. Run alongside
 * `npm run dev` in a second terminal:
 *
 *   npm run listener
 *
 * Swap ESTIMATION_BACKEND back to "api" (and add a real ANTHROPIC_API_KEY)
 * when you're ready to move off this and onto the real API — no other code
 * changes needed.
 */
import postgres from "postgres";
import { spawn } from "node:child_process";
import { writeFile, unlink, mkdtemp, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FOOD_ESTIMATE_SYSTEM_PROMPT, FOOD_ESTIMATE_JSON_SCHEMA } from "../lib/anthropic/foodEstimateSchema";
import { EXERCISE_ESTIMATE_SYSTEM_PROMPT, EXERCISE_ESTIMATE_JSON_SCHEMA } from "../lib/anthropic/exerciseEstimateSchema";

const POLL_INTERVAL_MS = 2000;
const MODEL = process.env.LISTENER_MODEL || "sonnet"; // claude CLI alias: opus | sonnet | fable

const MEDIA_TYPE_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

type ClaimedRequest = {
  id: string;
  kind: string;
  image_base64: string | null;
  media_type: string | null;
  user_text: string | null;
  input_text: string | null;
};

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });

async function claimNextRequest(): Promise<ClaimedRequest | null> {
  const rows = await sql<ClaimedRequest[]>`
    update estimate_requests
    set status = 'processing'
    where id = (
      select id from estimate_requests
      where status = 'pending'
      order by created_at asc
      limit 1
      for update skip locked
    )
    returning id, kind, image_base64, media_type, user_text, input_text
  `;
  return rows[0] ?? null;
}

function stripAnthropicApiKeyEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  return env;
}

function runClaudeCli(
  prompt: string,
  jsonSchema: object,
  tools: string[]
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const args = [
      "-p",
      prompt,
      "--output-format",
      "json",
      "--json-schema",
      JSON.stringify(jsonSchema),
      "--permission-mode",
      "bypassPermissions",
      "--no-session-persistence",
      "--model",
      MODEL,
    ];
    if (tools.length > 0) args.push("--tools", tools.join(","));

    const child = spawn("claude", args, {
      stdio: ["ignore", "pipe", "pipe"],
      // Strip any API-key style credentials from .env.local before they reach the
      // child — an ANTHROPIC_API_KEY (even a placeholder) silently overrides the
      // claude.ai OAuth login and makes `claude` try to auth with it instead.
      env: stripAnthropicApiKeyEnv(),
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));

    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`claude exited with code ${code}: ${stderr.slice(0, 500)}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout);
        if (parsed.is_error) {
          reject(new Error(parsed.result || "claude reported an error"));
          return;
        }
        if (!parsed.structured_output) {
          reject(new Error("No structured_output in claude response — check --json-schema support"));
          return;
        }
        resolve(parsed.structured_output);
      } catch (err) {
        reject(new Error(`Failed to parse claude output: ${(err as Error).message}`));
      }
    });
  });
}

function runFoodEstimate(imagePath: string, userText: string | null): Promise<Record<string, unknown>> {
  const prompt = [
    FOOD_ESTIMATE_SYSTEM_PROMPT,
    "",
    `Read the image at ${imagePath}.`,
    userText ? `The user described it as: "${userText}".` : "(no description provided)",
    "",
    "Respond with a JSON object matching the given schema. Do not include any other text or commentary.",
  ].join("\n");

  return runClaudeCli(prompt, FOOD_ESTIMATE_JSON_SCHEMA, ["Read"]);
}

function runFoodEstimateTextOnly(userText: string): Promise<Record<string, unknown>> {
  const prompt = [
    FOOD_ESTIMATE_SYSTEM_PROMPT,
    "",
    `No photo was provided. The user described their food as: "${userText}".`,
    "",
    "Respond with a JSON object matching the given schema. Do not include any other text or commentary.",
  ].join("\n");

  return runClaudeCli(prompt, FOOD_ESTIMATE_JSON_SCHEMA, []);
}

function runExerciseEstimate(inputJson: string): Promise<Record<string, unknown>> {
  const prompt = [
    EXERCISE_ESTIMATE_SYSTEM_PROMPT,
    "",
    `Activity details (JSON): ${inputJson}`,
    "",
    "Respond with a JSON object matching the given schema. Do not include any other text or commentary.",
  ].join("\n");

  return runClaudeCli(prompt, EXERCISE_ESTIMATE_JSON_SCHEMA, []);
}

async function processFood(req: ClaimedRequest): Promise<Record<string, unknown>> {
  if (!req.image_base64) {
    return await runFoodEstimateTextOnly(req.user_text || "");
  }

  const tmpDir = await mkdtemp(join(tmpdir(), "cal-tracker-"));
  const ext = MEDIA_TYPE_EXT[req.media_type || ""] || "jpg";
  const imagePath = join(tmpDir, `photo.${ext}`);
  try {
    await writeFile(imagePath, Buffer.from(req.image_base64, "base64"));
    return await runFoodEstimate(imagePath, req.user_text);
  } finally {
    await unlink(imagePath).catch(() => {});
    await rmdir(tmpDir).catch(() => {});
  }
}

async function processOne(): Promise<boolean> {
  const req = await claimNextRequest();
  if (!req) return false;

  console.log(`[listener] Processing ${req.kind} request ${req.id}…`);

  try {
    const result =
      req.kind === "exercise" ? await runExerciseEstimate(req.input_text || "{}") : await processFood(req);

    await sql`
      update estimate_requests
      set status = 'done', result = ${JSON.stringify(result)}::jsonb, completed_at = now()
      where id = ${req.id}
    `;
    const label =
      req.kind === "exercise"
        ? `${(result as { calories_burned?: number }).calories_burned ?? "?"} cal`
        : ((result as { food_name?: string }).food_name ?? "?");
    console.log(`[listener] Done: ${req.id} -> ${label}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[listener] Error on ${req.id}:`, message);
    await sql`
      update estimate_requests
      set status = 'error', error = ${message.slice(0, 500)}, completed_at = now()
      where id = ${req.id}
    `;
  }

  return true;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set — run via `npm run listener` so .env.local is loaded.");
    process.exit(1);
  }

  console.log("[listener] Watching estimate_requests for pending photos (Ctrl+C to stop).");
  console.log(`[listener] Model: ${MODEL} — billed against your Claude Code login, not a metered API key.`);

  for (;;) {
    const processed = await processOne();
    if (!processed) {
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
  }
}

main();
