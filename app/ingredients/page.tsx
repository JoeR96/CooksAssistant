import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { Header } from "@/components/header";
import { IngredientCatalogue } from "@/components/ingredient-catalogue";
import { ingredientQueries } from "@/lib/db/queries";

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const [entries, { show }] = await Promise.all([ingredientQueries.list(userId), searchParams]);
  return (
    <>
      <Header title="Ingredients" subtitle="Everything your recipes use, once each" />
      <IngredientCatalogue initialEntries={entries} initialShow={show === "pantry" || show === "freezer" ? show : "all"} />
    </>
  );
}
