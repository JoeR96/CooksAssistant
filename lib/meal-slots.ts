import type { MealType } from "@/lib/db/types";

export const MAX_PLAN_DAYS = 14;

/** One place in a plan that a meal can go. */
export interface Slot {
  day: string;
  mealType: MealType;
}

/** The slots every day has. Meals planned as "other" show with the snacks. */
export const SLOTS: { mealType: MealType; holds: MealType[] }[] = [
  { mealType: "breakfast", holds: ["breakfast"] },
  { mealType: "lunch", holds: ["lunch"] },
  { mealType: "dinner", holds: ["dinner"] },
  { mealType: "snack", holds: ["snack", "other"] },
];

/** The meals already in a slot. */
export const mealsIn = <T extends { scheduledDate: string; mealType: MealType }>(meals: T[], { day, mealType }: Slot): T[] => {
  const holds = SLOTS.find((slot) => slot.mealType === mealType)?.holds ?? [mealType];
  return meals.filter((meal) => meal.scheduledDate === day && holds.includes(meal.mealType));
};

/** Whether a recipe suits a slot. Lunches and dinners suit each other's, and sweet things suit snacks. */
export const suitsSlot = (recipe: { mealType: MealType; sweet: boolean }, slot: MealType) =>
  slot === "snack" ? recipe.sweet || recipe.mealType === "snack"
  : slot === "breakfast" ? recipe.mealType === "breakfast"
  : recipe.mealType === "lunch" || recipe.mealType === "dinner";
