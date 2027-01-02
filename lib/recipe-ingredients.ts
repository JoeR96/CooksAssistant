import type { RecipeIngredient } from "@/lib/db/types";
import { formatForCooking } from "@/lib/shopping/quantities";

/** One ingredient on a recipe's page, however many of the recipe's lines use it. */
export interface RecipeIngredientLine {
  name: string;
  /** Everything the recipe needs, or "" if it doesn't say. */
  total: string;
  /** What each part is for: "4 tsp for the beef", "sliced". */
  uses: string[];
}

export function recipeIngredientLines(lines: string[], links: RecipeIngredient[]): RecipeIngredientLine[] {
  // Not linked to the catalogue, so show it as written.
  if (links.length === 0) return lines.map((name) => ({ name, total: "", uses: [] }));

  const byEntry = new Map<string, RecipeIngredient[]>();
  for (const link of links) byEntry.set(link.ingredientId, [...(byEntry.get(link.ingredientId) ?? []), link]);
  return [...byEntry.values()].map((parts) => {
    const amountOf = ({ amount, unit }: RecipeIngredient) => (amount === null ? [] : [{ amount, unit }]);
    const product = parts[0].ingredient.label?.product;
    return {
      name: parts[0].ingredient.name + (product ? ` (${product})` : ""),
      total: formatForCooking(parts.flatMap(amountOf)),
      uses: parts.length === 1
        ? [parts[0].note ?? ""].filter(Boolean)
        : parts.map((part) => [formatForCooking(amountOf(part)), part.note].filter(Boolean).join(" ")).filter(Boolean),
    };
  });
}
