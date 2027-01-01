import { z } from "zod";
import type { PlannedMealWithTitle } from "@/lib/db/types";

/** Calories (kcal) and protein (grams) in one person's portion. Null means unknown. */
export interface Nutrition {
  calories: number | null;
  protein: number | null;
}

export const MAX_CALORIES = 5000;
export const MAX_PROTEIN = 500;

const amount = (max: number) => z.int().min(0).max(max);
export const caloriesField = amount(MAX_CALORIES);
export const proteinField = amount(MAX_PROTEIN);

/** For the recipe form. Null clears it, and leaving it out changes nothing. Anything else is ignored. */
export const caloriesSchema = caloriesField.nullish().catch(undefined);
export const proteinSchema = proteinField.nullish().catch(undefined);

export interface NutritionTotal {
  calories: number;
  protein: number;
  /** Meals that add something the totals don't know about, including quick sides, which have no figures. */
  incomplete: number;
}

/** What one person eats: a portion of each meal, however many it is cooked for. Skipped meals don't count. */
export function totalNutrition(meals: Pick<PlannedMealWithTitle, "calories" | "protein" | "quickSides" | "status">[]): NutritionTotal {
  const eaten = meals.filter((meal) => meal.status !== "skipped");
  return {
    calories: eaten.reduce((sum, meal) => sum + (meal.calories ?? 0), 0),
    protein: eaten.reduce((sum, meal) => sum + (meal.protein ?? 0), 0),
    incomplete: eaten.filter((meal) => meal.calories === null || meal.protein === null || meal.quickSides.length > 0).length,
  };
}

/** "484 kcal · 49g protein", with only what is known. Empty when nothing is. */
export const nutritionLabel = ({ calories, protein }: Nutrition) =>
  [calories !== null && `${calories.toLocaleString("en-GB")} kcal`, protein !== null && `${protein}g protein`].filter(Boolean).join(" · ");
