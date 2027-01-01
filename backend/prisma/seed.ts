import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { seedDemoUsers, loadDemoUsers } from './seed-users.js';
import { seedDemoEvents } from './seed-events.js';
import { seedDemoQR } from './seed-qr.js';
import { seedDemoPlanning } from './seed-planning.js';
import { seedDemoSchedules } from './seed-schedules.js';
import { seedDemoNotifications } from './seed-notifications.js';
import { previewRefresh, refreshDemoData, type RefreshScope } from './refresh-demo.js';

function assertLocalSeedTarget(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo seed is not allowed in production.');
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing.');
  }

  const url = new URL(databaseUrl);

  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ) {
    throw new Error('Demo seed is restricted to local PostgreSQL.');
  }

  console.log(`Database target: ${url.hostname}:${url.port || '5432'}${url.pathname}`);
}

function readOptions() {
  const args = process.argv.slice(2);

  const supported = ['--refresh-demo', '--rebuild-demo', '--refresh-qr', '--dry-run', '--confirm'];

  if (args.some((arg) => !supported.includes(arg))) {
    throw new Error('Unknown seed option.');
  }

  const refreshDemo = args.includes('--refresh-demo');
  const rebuildDemo = args.includes('--rebuild-demo');
  const refreshQR = args.includes('--refresh-qr');
  const dryRun = args.includes('--dry-run');
  const confirmed = args.includes('--confirm');

  if ([refreshDemo, refreshQR, rebuildDemo].filter(Boolean).length > 1) {
    throw new Error('Choose one refresh mode.');
  }

  const scope: RefreshScope | null = rebuildDemo
    ? 'rebuild'
    : refreshDemo
      ? 'demo'
      : refreshQR
        ? 'qr'
        : null;

  if (!scope && (dryRun || confirmed)) {
    throw new Error('Refresh mode is required.');
  }

  if (dryRun && confirmed) {
    throw new Error('Dry run and confirmation cannot be combined.');
  }

  if (scope && !dryRun && !confirmed) {
    throw new Error('Refresh requires --confirm. Run with --dry-run first.');
  }

  return { scope, dryRun };
}

async function main(): Promise<void> {
  assertLocalSeedTarget();

  const { scope, dryRun } = readOptions();

  await prisma.$transaction(
    async (tx) => {
      if (scope && dryRun) {
        await previewRefresh(tx, scope);
        console.log('Dry run completed. No records were changed.');
        return;
      }

      if (scope) {
        await refreshDemoData(tx, scope);
      }

      const now = new Date();
      const qrOnly = scope === 'qr';

      const users = qrOnly ? await loadDemoUsers(tx) : await seedDemoUsers(tx);

      const ordinaryGroups = qrOnly ? [] : await seedDemoEvents(tx, users, now);

      const qrGroups = await seedDemoQR(tx, users, now);

      await seedDemoSchedules(tx, users, ordinaryGroups, qrGroups, now, !qrOnly);

      if (!qrOnly) await seedDemoPlanning(tx, users, now);

      await seedDemoNotifications(tx, [...ordinaryGroups, ...qrGroups], now);

      console.table({
        demo_coordinators: users.coordinators.length,
        demo_volunteers: users.volunteers.length,
        ordinary_events: ordinaryGroups.length,
        ordinary_shifts: ordinaryGroups.reduce((count, group) => count + group.shifts.length, 0),
        qr_events: qrGroups.length,
        qr_shifts: qrGroups.reduce((count, group) => count + group.shifts.length, 0),
      });
    },
    {
      maxWait: 10000,
      timeout: 120000,
    },
  );

  console.log('Seed transaction completed successfully.');
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
