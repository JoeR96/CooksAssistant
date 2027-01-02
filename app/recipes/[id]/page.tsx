import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { RecipeDetailClient } from "@/components/recipe-detail-client";
import { recipeIngredientLines } from "@/lib/recipe-ingredients";
import { portionNutrition } from "@/lib/recipe-nutrition";
import { markupJson, recipeMarkup } from "@/lib/recipe-page";
import { getUserId } from "@/lib/auth/utils";
import { siteAddress } from "@/lib/connector/site";
import { ingredientQueries, recipeQueries } from "@/lib/db/queries";

interface RecipePageProps {
  params: Promise<{ id: string }>;
}

export default async function RecipePage({ params }: RecipePageProps) {
  const { id } = await params;
  const userId = await getUserId();
  
  // Try to get recipe with user context first, then fall back to public access
  let recipe = null;
  if (userId) {
    recipe = await recipeQueries.getById(id, userId);
  }
  
  // If not found with user context or no user, try public access
  if (!recipe) {
    recipe = await recipeQueries.getByIdPublic(id);
  }

  if (!recipe) {
    notFound();
  }

  const links = await ingredientQueries.forRecipes([recipe.id]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: markupJson(recipeMarkup(recipe, links, siteAddress(await headers()))) }} />
      <RecipeDetailClient recipe={recipe} ingredients={recipeIngredientLines(recipe.ingredients, links)} nutrition={portionNutrition(recipe, links)} userId={userId} />
    </>
  );
}
