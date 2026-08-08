import {
  pgTable,
  uuid,
  date,
  timestamp,
  text,
  numeric,
  integer,
  jsonb,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const userId = () =>
  uuid("user_id")
    .notNull()
    .default(sql`auth.uid()`);

export const foodLogs = pgTable(
  "food_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    logDate: date("log_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    name: text("name"),
    description: text("description"),
    photoPath: text("photo_path"),
    servingSize: text("serving_size"),
    calories: numeric("calories").notNull(),
    proteinG: numeric("protein_g"),
    carbsG: numeric("carbs_g"),
    fatG: numeric("fat_g"),
    fiberG: numeric("fiber_g"),
    sugarG: numeric("sugar_g"),
    source: text("source").notNull(), // 'ai_estimate' | 'ai_edited' | 'manual'
    aiRawResponse: jsonb("ai_raw_response"),
    aiConfidence: text("ai_confidence"), // 'low' | 'medium' | 'high'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("food_logs_user_date_idx").on(table.userId, table.logDate)]
);

export const weightLogs = pgTable(
  "weight_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    logDate: date("log_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    weightKg: numeric("weight_kg").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("weight_logs_user_date_unique").on(table.userId, table.logDate)]
);

export const waterLogs = pgTable(
  "water_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    logDate: date("log_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    amountMl: integer("amount_ml").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("water_logs_user_date_idx").on(table.userId, table.logDate)]
);

export const exerciseLogs = pgTable(
  "exercise_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    logDate: date("log_date").notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
    activityType: text("activity_type").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    caloriesBurned: numeric("calories_burned"),
    intensity: text("intensity"), // 'low' | 'moderate' | 'high'
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("exercise_logs_user_date_idx").on(table.userId, table.logDate)]
);

export const dailyGoals = pgTable(
  "daily_goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    effectiveDate: date("effective_date").notNull(),
    calorieTarget: numeric("calorie_target"),
    proteinTargetG: numeric("protein_target_g"),
    carbsTargetG: numeric("carbs_target_g"),
    fatTargetG: numeric("fat_target_g"),
    waterTargetMl: integer("water_target_ml"),
    exerciseMinutesTarget: integer("exercise_minutes_target"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("daily_goals_user_effective_date_unique").on(table.userId, table.effectiveDate)]
);

export const achievementDefinitions = pgTable("achievement_definitions", {
  id: text("id").primaryKey(), // slug, e.g. 'hydration_streak_7'
  category: text("category").notNull(), // 'food' | 'water' | 'exercise' | 'weight' | 'streak' | 'milestone'
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  criteria: jsonb("criteria").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const streaks = pgTable(
  "streaks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    metric: text("metric").notNull(), // 'water_goal' | 'exercise_goal' | 'calorie_goal' | 'food_logged'
    currentCount: integer("current_count").notNull().default(0),
    longestCount: integer("longest_count").notNull().default(0),
    lastCountedDate: date("last_counted_date"),
  },
  (table) => [unique("streaks_user_metric_unique").on(table.userId, table.metric)]
);

export const userAchievements = pgTable(
  "user_achievements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    achievementId: text("achievement_id")
      .notNull()
      .references(() => achievementDefinitions.id),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
    context: jsonb("context"),
  },
  (table) => [unique("user_achievements_user_achievement_unique").on(table.userId, table.achievementId)]
);

/**
 * Queue for the local Claude Code listener backend (scripts/estimate-listener.ts)
 * — see ESTIMATION_BACKEND in .env.local. Not used when ESTIMATION_BACKEND=api
 * (the real Anthropic API path). Holds two kinds of request: 'food' (photo +
 * optional text) and 'exercise' (text-only activity description + user stats).
 */
export const estimateRequests = pgTable(
  "estimate_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    kind: text("kind").notNull().default("food"), // 'food' | 'exercise'
    imageBase64: text("image_base64"), // food only
    mediaType: text("media_type"), // food only
    userText: text("user_text"), // food only — optional description
    inputText: text("input_text"), // exercise only — JSON-encoded {activityType, durationMinutes, intensity, weightKg, heightCm, age, sex}
    status: text("status").notNull().default("pending"), // 'pending' | 'processing' | 'done' | 'error'
    result: jsonb("result"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("estimate_requests_status_idx").on(table.status)]
);

/** One row per user: which unlockable companion (see lib/companions.ts) is active, its name, and goals-survey intake data. */
export const userProfile = pgTable("user_profile", {
  userId: uuid("user_id")
    .primaryKey()
    .default(sql`auth.uid()`),
  activeCompanion: text("active_companion").notNull().default("corgi"),
  /** Per-species nicknames, e.g. {"dino": "Rex", "corgi": "Biscuit"}. Species with no entry fall back to their default display name. */
  companionNames: jsonb("companion_names").notNull().default({}),
  heightCm: numeric("height_cm"),
  age: integer("age"),
  sex: text("sex"), // 'male' | 'female'
  activityLevel: text("activity_level"), // 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
  goalType: text("goal_type"), // 'lose' | 'maintain' | 'gain'
  /** The two quick-add water amounts (ml) shown on /water, e.g. [250, 500]. */
  waterQuickAmounts: jsonb("water_quick_amounts").notNull().default([250, 500]),
  surveyCompletedAt: timestamp("survey_completed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
