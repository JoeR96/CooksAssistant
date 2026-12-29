// Applies database changes at start-up on the VPS, where only one copy of the app runs.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.MIGRATE_ON_START !== 'true') return;

  const { migrate } = await import('drizzle-orm/postgres-js/migrator');
  const { db } = await import('@/lib/db');
  await migrate(db, { migrationsFolder: './drizzle' });
}
