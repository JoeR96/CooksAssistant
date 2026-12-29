import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { Header } from '@/components/header';
import { ShoppingList } from '@/components/shopping-list';
import { getShoppingView } from '@/lib/services/shopping-list-generator';

export default async function ShoppingListPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const { planName, items } = await getShoppingView(userId);
  return (
    <>
      <Header title="Shopping" subtitle={planName ? `From your plan: ${planName}` : undefined} />
      <ShoppingList initialItems={items} />
    </>
  );
}
