import type { Recipe } from "@/lib/db/types";

type Grouped = Pick<Recipe, "mealType" | "course" | "sweet">;

export interface RecipeGroup {
  value: string;
  label: string;
  has: (recipe: Grouped) => boolean;
}

/**
 * How the recipe list is filtered. A recipe can be in several: a yoghurt bowl is both Breakfast and Sweet.
 * These are only views of a recipe's own fields. The week plan still uses Meal Types.
 */
const MAIN_GROUPS: RecipeGroup[] = [
  { value: "breakfast", label: "Breakfast", has: ({ mealType }) => mealType === "breakfast" },
  { value: "lunch-dinner", label: "Lunch and dinner", has: ({ mealType }) => mealType === "lunch" || mealType === "dinner" },
  { value: "sweet", label: "Sweet", has: ({ sweet }) => sweet },
];

export const RECIPE_GROUPS: RecipeGroup[] = [
  { value: "all", label: "All", has: () => true },
  ...MAIN_GROUPS,
  // Whatever the others miss, so that every recipe can be found by filtering.
  { value: "other", label: "Other", has: (recipe) => !MAIN_GROUPS.some((group) => group.has(recipe)) },
];

export const COURSE_GROUPS: RecipeGroup[] = [
  { value: "main", label: "Mains", has: ({ course }) => course === "main" },
  { value: "side", label: "Sides", has: ({ course }) => course === "side" },
];
