import type { MealType } from "@/lib/db/types";

export const MEAL_TYPES: { value: MealType; label: string; tint: string }[] = [
  { value: "breakfast", label: "Breakfast", tint: "#5a4310" },
  { value: "lunch", label: "Lunch", tint: "#24482f" },
  { value: "dinner", label: "Dinner", tint: "#5c2a26" },
  { value: "snack", label: "Snack", tint: "#4b2f52" },
  { value: "other", label: "Other", tint: "#3a3d36" },
];

export const mealTypeInfo = (value: MealType) =>
  MEAL_TYPES.find((type) => type.value === value) ?? MEAL_TYPES[MEAL_TYPES.length - 1];
