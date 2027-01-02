import type { Recipe, RecipeIngredient } from "@/lib/db/types";
import { splitAmount } from "@/lib/ingredients";
import { gramsOf, standardFigures, type Figures, type Macros } from "@/lib/ingredients/figures";

/** One portion of a Recipe. Carbs and fat are null when they can't be worked out. */
export interface PortionNutrition {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  /** True when calories and protein were worked out from the ingredients, not saved with the recipe. */
  workedOut: boolean;
}

type Worked = Pick<Recipe, "ingredients" | "servings" | "calories" | "protein">;

const isOptional = (line: string) => /\boptional\b/i.test(line);
/** "cooked basmati rice, sliced" without what comes after the name. */
const nameIn = (line: string) => splitAmount(line).rest.replace(/\(.*?\)/g, " ").split(",")[0].trim();

/** The user's label figures, or the usual ones for what the line says ("light evaporated milk") or its catalogue entry. */
function figuresFor(line: string, { ingredient }: RecipeIngredient, isOnlyOne: boolean): Figures | undefined {
  const usual = (isOnlyOne ? standardFigures(nameIn(line).replace(/^cooked\s+/i, "")) : undefined) ?? standardFigures(ingredient.name);
  const { label } = ingredient;
  if (!label) return usual;
  return { ...label, trace: usual?.trace ?? false, weights: { ...usual?.weights, ...(label.scoop ? { scoop: label.scoop } : {}) } };
}

/** The uncooked weight of one use of an ingredient, or null when it isn't known. */
function weightOf(line: string, link: RecipeIngredient, figures: Figures): number | null {
  if (link.amount === null) return figures.trace ? 0 : null;
  const grams = gramsOf({ amount: link.amount, unit: link.unit }, figures.weights);
  if (grams === null || !/^cooked\b/i.test(nameIn(line))) return grams;
  return figures.weights.cooked ? grams * figures.weights.cooked : null;
}

/** Adds up every ingredient for one portion. Null when the servings, an amount or a food isn't known. Optional ones are left out. */
export function workOut(recipe: Worked, links: RecipeIngredient[]): Macros | null {
  if (!recipe.servings || links.length === 0) return null;
  const total: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const link of links) {
    const line = recipe.ingredients[link.line] ?? "";
    if (isOptional(line)) continue;
    const figures = figuresFor(line, link, links.filter((other) => other.line === link.line).length === 1);
    const grams = figures ? weightOf(line, link, figures) : null;
    if (!figures || grams === null) return null;
    for (const macro of ["calories", "protein", "carbs", "fat"] as const) total[macro] += (figures[macro] * grams) / 100 / recipe.servings;
  }
  return { calories: Math.round(total.calories), protein: Math.round(total.protein), carbs: Math.round(total.carbs), fat: Math.round(total.fat) };
}

/**
 * What to show for a portion. Figures saved with the recipe win. Carbs and fat then only count if
 * the ingredients come to about the same calories, so that the four always belong together.
 */
export function portionNutrition(recipe: Worked, links: RecipeIngredient[]): PortionNutrition {
  const { calories, protein } = recipe;
  const worked = workOut(recipe, links);
  if (calories === null && protein === null && worked) return { ...worked, workedOut: true };
  const agrees = worked && calories !== null && Math.abs(worked.calories - calories) <= calories * 0.15;
  return { calories, protein, carbs: agrees ? worked.carbs : null, fat: agrees ? worked.fat : null, workedOut: false };
}

/** A line for another app to read: "1 scoop protein powder" becomes "30g MyProtein Impact Whey" when the weight and product are known. */
export function lineForImport(line: string, links: RecipeIngredient[]): string {
  if (links.length !== 1) return line;
  const [link] = links;
  const figures = figuresFor(line, link, true);
  const grams = figures && link.amount !== null ? gramsOf({ amount: link.amount, unit: link.unit }, figures.weights) : null;
  const { amount, rest } = splitAmount(line);
  const product = link.ingredient.label?.product;
  const name = product ? [product, ...rest.split(",").slice(1).map((part) => part.trim())].join(", ") : rest;
  const isMeasured = ["g", "ml", "tsp", "tbsp"].includes(link.unit);
  if (!amount || grams === null || isMeasured) return product && amount ? `${line.slice(0, line.length - rest.length)}${name}` : line;
  return `${Math.round(grams)}g ${name}`;
}
