export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type GoalType = "lose" | "maintain" | "gain";
export type Sex = "male" | "female";

export const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: "sedentary", label: "Sedentary", hint: "Little to no exercise" },
  { value: "light", label: "Lightly active", hint: "Light exercise 1-3 days/week" },
  { value: "moderate", label: "Moderately active", hint: "Moderate exercise 3-5 days/week" },
  { value: "active", label: "Active", hint: "Hard exercise 6-7 days/week" },
  { value: "very_active", label: "Very active", hint: "Physical job or 2x/day training" },
];

export const GOAL_TYPES: { value: GoalType; label: string; hint: string }[] = [
  { value: "lose", label: "Lose weight", hint: "~0.5kg/week deficit" },
  { value: "maintain", label: "Maintain weight", hint: "Stay at current weight" },
  { value: "gain", label: "Gain weight", hint: "~0.25kg/week surplus" },
];

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const EXERCISE_MINUTES_BY_ACTIVITY: Record<ActivityLevel, number> = {
  sedentary: 20,
  light: 30,
  moderate: 45,
  active: 60,
  very_active: 75,
};

export type SurveyInput = {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activityLevel: ActivityLevel;
  goalType: GoalType;
};

export type SuggestedGoals = {
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  exerciseMinutesTarget: number;
};

/** Mifflin-St Jeor BMR -> activity-adjusted TDEE -> goal-adjusted calories, with a moderate-protein macro split. */
export function computeSuggestedGoals(input: SurveyInput): SuggestedGoals {
  const { weightKg, heightCm, age, sex, activityLevel, goalType } = input;

  const bmr =
    sex === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const tdee = bmr * ACTIVITY_MULTIPLIERS[activityLevel];

  const calorieTarget = Math.round(
    goalType === "lose" ? tdee - 500 : goalType === "gain" ? tdee + 300 : tdee
  );

  const proteinTargetG = Math.round(weightKg * 1.8);
  const fatTargetG = Math.round((calorieTarget * 0.25) / 9);
  const carbsTargetG = Math.max(
    0,
    Math.round((calorieTarget - proteinTargetG * 4 - fatTargetG * 9) / 4)
  );

  const waterTargetMl = Math.round(weightKg * 35);
  const exerciseMinutesTarget = EXERCISE_MINUTES_BY_ACTIVITY[activityLevel];

  return { calorieTarget, proteinTargetG, carbsTargetG, fatTargetG, waterTargetMl, exerciseMinutesTarget };
}
