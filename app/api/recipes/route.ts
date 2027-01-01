import { NextRequest, NextResponse } from "next/server";
import { requireAuth, getUserId } from "@/lib/auth/utils";
import { recipeQueries } from "@/lib/db/queries";
import { caloriesSchema, proteinSchema } from "@/lib/nutrition";
import { servingsSchema } from "@/lib/servings";
import { courseEnum, mealTypeEnum } from "@/lib/db/schema";

export async function GET(request: NextRequest) {
  try {
    const userId = await getUserId();
    const { searchParams } = new URL(request.url);

    const mealType = mealTypeEnum.enumValues.find((value) => value === searchParams.get("mealType"));
    const course = courseEnum.enumValues.find((value) => value === searchParams.get("course"));
    const term = searchParams.get("search")?.trim() || undefined;

    const recipes = await recipeQueries.find({ userId: userId ?? undefined, mealType, course, term });

    return NextResponse.json(recipes);
  } catch (error) {
    console.error("Error fetching recipes:", error);
    return NextResponse.json(
      { error: "Failed to fetch recipes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireAuth();
    const body = await request.json();

    const { title, description, mealType, course, sweet, servings, calories, protein, ingredients, steps, tags, imageUrl } = body;

    if (!title || !ingredients || !steps || !mealType) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const newRecipe = await recipeQueries.create({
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
      createdBy: userId,
    });

    return NextResponse.json(newRecipe, { status: 201 });
  } catch (error) {
    console.error("Error creating recipe:", error);
    return NextResponse.json(
      { error: "Failed to create recipe" },
      { status: 500 }
    );
  }
}
