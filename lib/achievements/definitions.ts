export type StreakCriteria = { type: "streak"; metric: string; days: number };
export type CountCriteria = { type: "count"; metric: string; count: number };
export type GapReturnCriteria = { type: "gap_return"; metric: string; gapDays: number };
export type AchievementCriteria = StreakCriteria | CountCriteria | GapReturnCriteria;

export type AchievementDefinition = {
  id: string;
  category: "food" | "water" | "exercise" | "weight" | "streak" | "milestone";
  name: string;
  description: string;
  icon: string;
  criteria: AchievementCriteria;
  sortOrder: number;
};

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  { id: "first_bite", category: "food", name: "First Bite", description: "Feed your companion for the first time.", icon: "🐾", criteria: { type: "count", metric: "food_logged", count: 1 }, sortOrder: 1 },
  { id: "food_streak_7", category: "streak", name: "Well Fed Week", description: "Feed your companion 7 days in a row.", icon: "🌿", criteria: { type: "streak", metric: "food_logged", days: 7 }, sortOrder: 2 },
  { id: "food_streak_30", category: "streak", name: "Loyal Companion", description: "Feed your companion 30 days in a row.", icon: "🌳", criteria: { type: "streak", metric: "food_logged", days: 30 }, sortOrder: 3 },
  { id: "hydration_streak_3", category: "water", name: "Splash Zone", description: "Hit your water goal 3 days in a row.", icon: "💧", criteria: { type: "streak", metric: "water_goal", days: 3 }, sortOrder: 10 },
  { id: "hydration_streak_7", category: "water", name: "River Otter", description: "Hit your water goal 7 days in a row.", icon: "🌊", criteria: { type: "streak", metric: "water_goal", days: 7 }, sortOrder: 11 },
  { id: "hydration_streak_30", category: "water", name: "Hydration Master", description: "Hit your water goal 30 days in a row.", icon: "🌊", criteria: { type: "streak", metric: "water_goal", days: 30 }, sortOrder: 12 },
  { id: "exercise_streak_3", category: "exercise", name: "Playtime", description: "Hit your exercise goal 3 days in a row.", icon: "🎾", criteria: { type: "streak", metric: "exercise_goal", days: 3 }, sortOrder: 20 },
  { id: "exercise_streak_7", category: "exercise", name: "Zoomies", description: "Hit your exercise goal 7 days in a row.", icon: "🐇", criteria: { type: "streak", metric: "exercise_goal", days: 7 }, sortOrder: 21 },
  { id: "exercise_streak_30", category: "exercise", name: "Forest Athlete", description: "Hit your exercise goal 30 days in a row.", icon: "🏆", criteria: { type: "streak", metric: "exercise_goal", days: 30 }, sortOrder: 22 },
  { id: "calorie_goal_streak_3", category: "food", name: "Balanced Diet", description: "Stay within your calorie goal 3 days in a row.", icon: "🥕", criteria: { type: "streak", metric: "calorie_goal", days: 3 }, sortOrder: 30 },
  { id: "calorie_goal_streak_7", category: "food", name: "Dialed In", description: "Stay within your calorie goal 7 days in a row.", icon: "🍎", criteria: { type: "streak", metric: "calorie_goal", days: 7 }, sortOrder: 31 },
  { id: "weight_streak_7", category: "weight", name: "Tracking Steady", description: "Log your weight 7 days in a row.", icon: "⚖️", criteria: { type: "streak", metric: "weight_logged", days: 7 }, sortOrder: 40 },
  { id: "century_club", category: "milestone", name: "Century Club", description: "Feed your companion 100 times.", icon: "🌟", criteria: { type: "count", metric: "food_logged", count: 100 }, sortOrder: 50 },
  { id: "comeback", category: "milestone", name: "Welcome Back", description: "Returned to feed your companion after a few days away.", icon: "🌱", criteria: { type: "gap_return", metric: "food_logged", gapDays: 3 }, sortOrder: 51 },
];
