import { z } from "zod";

export const foodEstimateSchema = z.object({
  food_name: z.string().describe("Short name of the food/dish"),
  serving_size: z.string().describe('e.g. "1 cup (240g)", "medium apple"'),
  calories: z.number().describe("Estimated total calories for the serving shown"),
  protein_g: z.number(),
  carbs_g: z.number(),
  fat_g: z.number(),
  fiber_g: z.number().optional().describe("Omit if not visually inferable"),
  sugar_g: z.number().optional().describe("Omit if not visually inferable"),
  confidence: z.enum(["low", "medium", "high"]),
  notes: z.string().describe("Assumptions made about preparation, portion size, or ingredients"),
});

export type FoodEstimate = z.infer<typeof foodEstimateSchema>;

export const FOOD_ESTIMATE_SYSTEM_PROMPT = `You are a nutrition-estimation assistant. Given a photo of food and an optional description, or a text-only description when no photo is available, estimate its calories, serving size, and macronutrients.

When a photo is provided, use visual portion cues (plate size, utensils, packaging) and any text the user provided. When there is no photo, reason carefully from the text description alone — assume a typical/standard preparation and portion size for the described food unless the user specifies otherwise. Always fill in every required field with your best estimate — never leave calories or macros blank, since this is a draft the user will review and correct. Set confidence honestly: "high" for clearly identifiable, standard-portion foods; "low" for ambiguous photos, vague descriptions, mixed dishes, or unusual portions. Note any assumptions about preparation or ingredients in "notes".`;

/**
 * Plain JSON Schema mirror of `foodEstimateSchema` above, for the `claude --json-schema`
 * flag (scripts/estimate-listener.ts) — the CLI takes raw JSON Schema, not a Zod object.
 * Keep the two in sync by hand if you change one.
 */
export const FOOD_ESTIMATE_JSON_SCHEMA = {
  type: "object",
  properties: {
    food_name: { type: "string", description: "Short name of the food/dish" },
    serving_size: { type: "string", description: 'e.g. "1 cup (240g)", "medium apple"' },
    calories: { type: "number", description: "Estimated total calories for the serving shown" },
    protein_g: { type: "number" },
    carbs_g: { type: "number" },
    fat_g: { type: "number" },
    fiber_g: { type: "number", description: "Omit if not visually inferable" },
    sugar_g: { type: "number", description: "Omit if not visually inferable" },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
    notes: { type: "string", description: "Assumptions made about preparation, portion size, or ingredients" },
  },
  required: ["food_name", "serving_size", "calories", "protein_g", "carbs_g", "fat_g", "confidence", "notes"],
} as const;
