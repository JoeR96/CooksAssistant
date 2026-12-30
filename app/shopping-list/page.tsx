import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { Header } from '@/components/header';
import { ShoppingList } from '@/components/shopping-list';
import { getShoppingView, refreshCurrentShoppingList } from '@/lib/services/shopping-list-generator';

export default async function ShoppingListPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  // Planned amounts are worked out by code, so bring them up to date after a release changes how.
  await refreshCurrentShoppingList(userId).catch((error) => console.error('Error refreshing shopping list:', error));
  const { planName, items } = await getShoppingView(userId);
  return (
    <>
      <Header title="Shopping" subtitle={planName ? `From your plan: ${planName}` : undefined} />
      <ShoppingList initialItems={items} />
    </>
  );
}
