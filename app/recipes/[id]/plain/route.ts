import { NextRequest } from "next/server";
import { z } from "zod";
import { siteAddress } from "@/lib/connector/site";
import { ingredientQueries, recipeQueries } from "@/lib/db/queries";
import { plainRecipePage } from "@/lib/recipe-page";

/** What `middleware.ts` serves at a recipe's own address when the reader isn't a browser, such as MacroFactor's importer. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const recipe = id.success ? await recipeQueries.getByIdPublic(id.data) : null;
  if (!recipe) return new Response("Recipe not found", { status: 404 });
  const page = plainRecipePage(recipe, await ingredientQueries.forRecipes([recipe.id]), siteAddress(request.headers));
  return new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
