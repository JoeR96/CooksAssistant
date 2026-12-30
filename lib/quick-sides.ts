import { z } from "zod";
import { BASES, EXTRAS, type MealOption } from "@/lib/shopping/meal-builder";

/**
 * Sides that need no Recipe, such as chips. A Planned Meal stores their ids, and what to buy for
 * them comes from the meal builder's amounts, so change those in `lib/shopping/meal-builder.ts`.
 */
const IDS = ["chips", "potatoes", "sweet-potato", "rice", "jollof", "green-beans", "broccoli", "peas", "spinach", "plantain"];

export const QUICK_SIDES = [...BASES, ...EXTRAS].filter(({ id }) => IDS.includes(id));

export const quickSidesSchema = z.array(z.enum(IDS)).max(IDS.length);

/** Leaves out ids that are no longer offered. */
export const quickSides = (ids: string[]): MealOption[] => QUICK_SIDES.filter(({ id }) => ids.includes(id));

/** "chips and green beans" */
export function quickSideNames(ids: string[]): string {
  const names = quickSides(ids).map(({ label }) => label.toLowerCase());
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
