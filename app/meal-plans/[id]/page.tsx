import { notFound, redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { mealPlanQueries } from '@/lib/db/queries';

/** Plans are shown as weeks, so a link to one plan opens the week it starts in. */
export default async function MealPlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const { id } = await params;
  const plan = await mealPlanQueries.getById(id, userId);
  if (!plan) notFound();
  redirect(`/meal-plans?week=${plan.startDate}`);
}
