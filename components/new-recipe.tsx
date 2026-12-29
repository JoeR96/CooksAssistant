"use client";

import { useRouter } from "next/navigation";
import { RecipeFormModal } from "./recipe-form-modal";

/** The add form for a direct link to /recipes/new. Closing or saving goes to the recipes. */
export function NewRecipe() {
  const router = useRouter();
  return <RecipeFormModal open onClose={() => router.replace("/")} />;
}
