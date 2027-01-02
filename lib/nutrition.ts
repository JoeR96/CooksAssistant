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

const per100g = z.number().min(0).max(100);
/** Label figures for 100g of a product. See `ingredients.label`. */
export const labelSchema = z.object({
  product: z.string().trim().min(1).max(100).optional(),
  calories: z.number().min(0).max(900),
  protein: per100g,
  carbs: per100g,
  fat: per100g,
  scoop: z.number().positive().max(500).optional(),
});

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

/** "484 kcal · 49g protein · 52g carbs · 9g fat", with only what is known. Empty when nothing is. */
export const nutritionLabel = ({ calories, protein, carbs = null, fat = null }: Nutrition & { carbs?: number | null; fat?: number | null }) =>
  [calories !== null && `${calories.toLocaleString("en-GB")} kcal`, protein !== null && `${protein}g protein`, carbs !== null && `${carbs}g carbs`, fat !== null && `${fat}g fat`].filter(Boolean).join(" · ");
