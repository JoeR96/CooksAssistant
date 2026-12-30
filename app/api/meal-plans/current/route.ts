import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/utils';
import { addDays, daysBetween, rangeLabel, today } from '@/lib/dates';
import { mealPlanQueries, plannedMealQueries } from '@/lib/db/queries';
import { MAX_PLAN_DAYS } from '@/lib/meal-slots';
import { shopForMealPlan } from '@/lib/services/shopping-list-generator';

/** The days left in the plan that covers today, and what is in them. No days means there is no plan. */
export async function GET() {
  const userId = await requireAuth();
  const now = today();
  const plan = await mealPlanQueries.getCovering(userId, now);
  if (!plan) return NextResponse.json({ days: [], meals: [] });
  return NextResponse.json({
    days: daysBetween(now, plan.endDate),
    meals: await plannedMealQueries.listBetween(userId, now, plan.endDate),
  });
}

const bodySchema = z.object({ days: z.int().min(1).max(MAX_PLAN_DAYS) });

/** Plans this many days from today, by starting a plan or changing where the current one ends. No meal is ever removed. */
export async function PUT(request: NextRequest) {
  const userId = await requireAuth();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: `days must be from 1 to ${MAX_PLAN_DAYS}` }, { status: 400 });

  const now = today();
  const plan = await mealPlanQueries.setDays(userId, now, addDays(now, body.data.days - 1), rangeLabel);
  await shopForMealPlan(plan.id, userId);
  return NextResponse.json(plan);
}
