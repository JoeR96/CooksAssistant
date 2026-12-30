import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { Header } from '@/components/header';
import { MealPlanner } from '@/components/meal-planner';
import { addDays, rangeLabel, today } from '@/lib/dates';
import { mealPlanQueries, plannedMealQueries } from '@/lib/db/queries';

export default async function MealPlansPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const now = today();
  const plan = await mealPlanQueries.getCovering(userId, now);
  // Looks well past the plan's end, so that meals beyond it are never lost from view.
  const meals = await plannedMealQueries.listBetween(userId, plan?.startDate ?? now, addDays(now, 366));

  return (
    <>
      <Header title="Plan" subtitle={plan ? rangeLabel(now, plan.endDate) : undefined} />
      <MealPlanner today={now} plan={plan && { startDate: plan.startDate, endDate: plan.endDate }} meals={meals} />
    </>
  );
}
