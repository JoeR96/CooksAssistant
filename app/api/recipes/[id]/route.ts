import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/utils";
import { recipeQueries } from "@/lib/db/queries";
import { caloriesSchema, proteinSchema } from "@/lib/nutrition";
import { servingsSchema } from "@/lib/servings";
import { courseEnum } from "@/lib/db/schema";
import { isForeignKeyError } from "@/lib/db/errors";
import { refreshCurrentShoppingList } from "@/lib/services/shopping-list-generator";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const userId = await requireAuth();
    const recipe = await recipeQueries.getById(id, userId);

    if (!recipe) {
      return NextResponse.json(
        { error: "Recipe not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(recipe);
  } catch (error) {
    console.error("Error fetching recipe:", error);
    return NextResponse.json(
      { error: "Failed to fetch recipe" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const userId = await requireAuth();
    const body = await request.json();

    const { title, description, mealType, course, sweet, servings, calories, protein, ingredients, steps, tags, imageUrl } = body;

    const updatedRecipe = await recipeQueries.update(id, userId, {
      title,
      description,
      mealType,
      course: courseEnum.enumValues.find((value) => value === course),
      sweet: typeof sweet === "boolean" ? sweet : undefined,
      servings: servingsSchema.parse(servings),
      calories: caloriesSchema.parse(calories),
      protein: proteinSchema.parse(protein),
      ingredients,
      steps,
      tags: tags || [],
      imageUrl,
    });

    if (!updatedRecipe) {
      return NextResponse.json(
        { error: "Recipe not found or unauthorized" },
        { status: 404 }
      );
    }

    // The recipe is saved by now, so a problem with the list must not report the edit as failed.
    await refreshCurrentShoppingList(userId).catch((error) => console.error("Error refreshing shopping list:", error));
    return NextResponse.json(updatedRecipe);
  } catch (error) {
    console.error("Error updating recipe:", error);
    return NextResponse.json(
      { error: "Failed to update recipe" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const userId = await requireAuth();
    const deleted = await recipeQueries.delete(id, userId);

    if (!deleted) {
      return NextResponse.json(
        { error: "Recipe not found or unauthorized" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (isForeignKeyError(error)) {
      return NextResponse.json(
        { error: "This recipe is in a meal plan. Remove it from the plan first." },
        { status: 409 }
      );
    }
    console.error("Error deleting recipe:", error);
    return NextResponse.json(
      { error: "Failed to delete recipe" },
      { status: 500 }
    );
  }
}