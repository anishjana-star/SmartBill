import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({ url: './dev.db' });

const globalForPrisma = globalThis as unknown as {
  prisma_new: PrismaClient | undefined;
  remindersInitialized: boolean | undefined;
}

export const prisma = globalForPrisma.prisma_new ?? new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma_new = prisma

// Auto-reminder initialization
if (!globalForPrisma.remindersInitialized) {
  globalForPrisma.remindersInitialized = true;
  
  // Delay the start by a few seconds to let the Next.js server fully boot
  setTimeout(async () => {
    try {
      // Dynamic import to prevent circular dependencies
      const { processReminders } = await import('@/app/actions/cron');
      
      console.log('Starting Auto-Reminder Job...');
      await processReminders(); // Run once on startup
      
      // Run every 12 hours (1000 * 60 * 60 * 12)
      setInterval(async () => {
        console.log('Running scheduled auto-reminders...');
        await processReminders();
      }, 1000 * 60 * 60 * 12);
      
    } catch (err) {
      console.error('Failed to initialize auto-reminders:', err);
    }
  }, 5000);
}
