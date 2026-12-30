import { redirect } from 'next/navigation';

/** There is one planner, for the days from today, so old links to a single plan open that. */
export default function MealPlanDetailPage() {
  redirect('/meal-plans');
}
