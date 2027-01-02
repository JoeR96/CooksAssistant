import { readMethod } from "@/lib/cooking";
import type { Recipe, RecipeIngredient } from "@/lib/db/types";
import { mealTypeInfo } from "@/lib/meal-types";
import { nutritionLabel } from "@/lib/nutrition";
import { lineForImport, portionNutrition } from "@/lib/recipe-nutrition";

const importLines = (recipe: Recipe, links: RecipeIngredient[]) =>
  recipe.ingredients.map((line, index) => lineForImport(line, links.filter((link) => link.line === index)));

/** The recipe as schema.org markup, which MacroFactor and other apps import from. */
export function recipeMarkup(recipe: Recipe, links: RecipeIngredient[], site: string) {
  const { calories, protein, carbs, fat } = portionNutrition(recipe, links);
  const grams = (amount: number | null) => (amount === null ? undefined : `${amount} g`);
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    url: `${site}/recipes/${recipe.id}`,
    description: recipe.description ?? undefined,
    image: recipe.imageUrl ? [new URL(recipe.imageUrl, site).href] : undefined,
    author: { "@type": "Organization", name: "Cooks Assistant" },
    datePublished: recipe.createdAt.toISOString().slice(0, 10),
    recipeCategory: mealTypeInfo(recipe.mealType).label,
    keywords: recipe.tags?.join(", ") || undefined,
    recipeYield: recipe.servings ? `${recipe.servings} serving${recipe.servings === 1 ? "" : "s"}` : undefined,
    recipeIngredient: importLines(recipe, links),
    recipeInstructions: readMethod(recipe.steps).map(({ text }) => ({ "@type": "HowToStep", text })),
    nutrition: calories === null && protein === null ? undefined : {
      "@type": "NutritionInformation",
      servingSize: "1 serving",
      calories: calories === null ? undefined : `${calories} calories`,
      proteinContent: grams(protein),
      carbohydrateContent: grams(carbs),
      fatContent: grams(fat),
    },
  };
}

/** JSON that can sit inside a script element, whatever a recipe's text holds. */
export const markupJson = (markup: object) => JSON.stringify(markup).replace(/</g, "\\u003c");

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The recipe as a page that needs no JavaScript, for apps and link previews that read a page without running it. */
export function plainRecipePage(recipe: Recipe, links: RecipeIngredient[], site: string): string {
  const nutrition = nutritionLabel(portionNutrition(recipe, links));
  const list = (items: string[]) => items.map((item) => `<li>${escape(item)}</li>`).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(recipe.title)}</title>
<link rel="canonical" href="${escape(`${site}/recipes/${recipe.id}`)}">
<script type="application/ld+json">${markupJson(recipeMarkup(recipe, links, site))}</script>
</head>
<body>
<h1>${escape(recipe.title)}</h1>
${recipe.description ? `<p>${escape(recipe.description)}</p>` : ""}
${recipe.servings ? `<p>Serves ${recipe.servings}</p>` : ""}
${nutrition ? `<p>Per serving: ${escape(nutrition)}</p>` : ""}
<h2>Ingredients</h2>
<ul>
${list(importLines(recipe, links))}
</ul>
<h2>Method</h2>
<ol>
${list(readMethod(recipe.steps).map(({ text }) => text))}
</ol>
</body>
</html>`;
}
