import { Header } from "@/components/header";
import { NewRecipe } from "@/components/new-recipe";
import { requireAuth } from "@/lib/auth/utils";

export default async function NewRecipePage() {
  await requireAuth();

  return (
    <>
      <Header title="Recipes" />
      <NewRecipe />
    </>
  );
}
