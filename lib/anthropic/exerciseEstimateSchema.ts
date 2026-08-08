import { z } from "zod";

export const exerciseEstimateSchema = z.object({
  calories_burned: z.number().describe("Estimated total calories burned for this activity"),
  met_value: z.number().describe("The MET (metabolic equivalent) value used for this activity/intensity"),
  confidence: z.enum(["low", "medium", "high"]),
  notes: z.string().describe("Brief reasoning: which MET table entry was used and why"),
});

export type ExerciseEstimate = z.infer<typeof exerciseEstimateSchema>;

export const EXERCISE_ESTIMATE_SYSTEM_PROMPT = `You are an exercise calorie-burn estimation assistant. Given a free-text activity description, its duration, an optional intensity level, and the person's body stats (weight, height, age, sex), estimate calories burned.

Method: pick the closest matching activity from the standard Compendium of Physical Activities MET (metabolic equivalent) values — adjust up or down within a reasonable range for the stated intensity (low/moderate/high) when given. Compute calories using calories = MET * weight_kg * duration_hours. Always fill in every field with your best estimate — never leave calories_burned blank, since this is a draft the user will review and correct. Set confidence honestly: "high" for common, clearly-described activities; "low" for vague or unusual descriptions. Briefly note which MET value you used and why in "notes".`;

/**
 * Plain JSON Schema mirror of `exerciseEstimateSchema` above, for the `claude --json-schema`
 * flag (scripts/estimate-listener.ts) — the CLI takes raw JSON Schema, not a Zod object.
 * Keep the two in sync by hand if you change one.
 */
export const EXERCISE_ESTIMATE_JSON_SCHEMA = {
  type: "object",
  properties: {
    calories_burned: { type: "number", description: "Estimated total calories burned for this activity" },
    met_value: { type: "number", description: "The MET value used for this activity/intensity" },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
    notes: { type: "string", description: "Brief reasoning: which MET table entry was used and why" },
  },
  required: ["calories_burned", "met_value", "confidence", "notes"],
} as const;
