import { notFound, redirect } from 'next/navigation';
import { CookingView } from '@/components/cooking-view';
import { getUserId } from '@/lib/auth/utils';
import { readMethod } from '@/lib/cooking';
import { addDays, today, weekStart } from '@/lib/dates';
import { plannedMealQueries, recipeQueries } from '@/lib/db/queries';

export default async function CookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId();
  const recipe = (userId ? await recipeQueries.getById(id, userId) : null) ?? (await recipeQueries.getByIdPublic(id));
  if (!recipe) notFound();

  const steps = readMethod(recipe.steps ?? '');
  if (steps.length === 0) redirect(`/recipes/${id}`);

  // The meal this week that cooking this recipe most likely completes: the one nearest today.
  const now = today();
  const monday = weekStart(now);
  const distance = (day: string) => Math.abs(Date.parse(day) - Date.parse(now));
  const meal = userId
    ? (await plannedMealQueries.listBetween(userId, monday, addDays(monday, 6)))
        .filter((planned) => planned.recipeId === id && planned.status === 'planned')
        .sort((a, b) => distance(a.scheduledDate) - distance(b.scheduledDate))[0]
    : undefined;

  return (
    <CookingView
      recipe={{ id: recipe.id, title: recipe.title, ingredients: recipe.ingredients }}
      steps={steps}
      meal={meal ? { id: meal.id, mealPlanId: meal.mealPlanId, scheduledDate: meal.scheduledDate, mealType: meal.mealType } : null}
    />
  );
}
