import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { mealPlanQueries } from '@/lib/db/queries';
import { Header } from '@/components/header';
import { Container, Typography, Card, CardContent, Stack } from '@mui/material';

export default async function MealPlansPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const plans = await mealPlanQueries.listByUser(userId);

  return (
    <>
    <Header title="Plan" />
    <Container maxWidth="lg" sx={{ py: 2 }}>
      {plans.length === 0 ? (
        <Card>
          <CardContent>
            <Typography color="text.secondary">
              No meal plans yet.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {plans.map(plan => (
            <Link
              key={plan.id}
              href={`/meal-plans/${plan.id}`}
              style={{ textDecoration: 'none' }}
            >
              <Card sx={{ '&:hover': { boxShadow: 4 } }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 500 }}>{plan.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {plan.startDate} – {plan.endDate}
                  </Typography>
                </CardContent>
              </Card>
            </Link>
          ))}
        </Stack>
      )}
    </Container>
    </>
  );
}
