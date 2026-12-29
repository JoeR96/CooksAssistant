import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { Header } from '@/components/header';
import { MealPlanner } from '@/components/meal-planner';
import { addDays, isDay, today, weekLabel, weekStart } from '@/lib/dates';
import { plannedMealQueries, shoppingListQueries } from '@/lib/db/queries';

export default async function MealPlansPage({ searchParams }: { searchParams: Promise<{ week?: string | string[] }> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const { week } = await searchParams;
  const now = today();
  const monday = weekStart(isDay(week) ? week : now);
  const thisWeek = weekStart(now);
  const [meals, list] = await Promise.all([
    plannedMealQueries.listBetween(userId, monday, addDays(monday, 6)),
    shoppingListQueries.getCurrent(userId),
  ]);

  const title = monday === thisWeek ? 'This week' : monday === addDays(thisWeek, 7) ? 'Next week' : 'Plan';
  return (
    <>
      <Header title={title} subtitle={weekLabel(monday)} />
      <MealPlanner key={monday} monday={monday} today={now} meals={meals} shoppingPlanId={list?.mealPlanId ?? null} />
    </>
  );
}
