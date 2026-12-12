import { env, assertProductionConfig, criticalProductionIssues } from './env.js';
import { initDb, getDb, queryOne } from './db.js';
import { createApp } from './app.js';
import { releaseExpiredOrders } from './lib/orders.js';
import { OutboxWorker } from './core/outbox/index.js';
import { registerOutboxSubscribers } from './workers/subscribers.js';
import { processPendingShippingOutboxBatch } from './lib/fulfilmentRouter.js';
import { startMongoSyncWorker, stopMongoSyncWorker } from './lib/mongoSync.js';


async function main(): Promise<void> {
  const db = initDb(env.databasePath);

  if (env.isProduction) {
    const issues = assertProductionConfig();
    for (const issue of issues) console.warn(JSON.stringify({ level: 'warn', msg: 'production_config', issue }));
    const critical = criticalProductionIssues(issues);
    if (critical.length > 0) {
      console.error(
        JSON.stringify({ level: 'error', msg: 'refusing_to_start_insecure_configuration', issues: critical }),
      );
      process.exit(1);
    }
  }

  const hasProducts = queryOne<{ count: number }>(db, 'SELECT COUNT(*) AS count FROM products');
  if (process.env.SEED_ON_START === 'true' && (hasProducts?.count ?? 0) === 0) {
    const { seed } = await import('./seed.js');
    await seed(db, { reset: false });
  }

  try {
    const released = releaseExpiredOrders(db);
    if (released) console.log(JSON.stringify({ level: 'info', msg: 'expired_reservations_released', count: released }));
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', msg: 'expiry_sweep_failed', error: String(error) }));
  }

  const sweep = setInterval(() => {
    try {
      const count = releaseExpiredOrders(db);
      if (count) console.log(JSON.stringify({ level: 'info', msg: 'expired_reservations_released', count }));
    } catch (error) {
      console.error(JSON.stringify({ level: 'error', msg: 'expiry_sweep_failed', error: String(error) }));
    }
  }, 60_000);
  sweep.unref();

  const app = createApp(db);
  const server = app.listen(env.port, () => {
    console.log(
      JSON.stringify({
        level: 'info',
        msg: 'pahadi_roots_api_started',
        port: env.port,
        env: env.nodeEnv,
        payments: env.razorpay.configured ? 'configured' : 'unconfigured',
        devPayments: env.allowDevPayments,
        email: env.email.provider,
      }),
    );
  });
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  registerOutboxSubscribers(db);
  const outboxWorker = new OutboxWorker(db, 3000, 25);
  outboxWorker.start();
  startMongoSyncWorker(db);

  const shippingSyncTimer = setInterval(() => {
    void processPendingShippingOutboxBatch(db, 10).catch((err) => {
      console.error(
        JSON.stringify({
          level: 'error',
          msg: 'shipping_sync_worker_failed',
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    });
  }, 15_000);
  shippingSyncTimer.unref();

  const shutdown = (signal: string) => {
    console.log(JSON.stringify({ level: 'info', msg: 'shutting_down', signal }));
    outboxWorker.stop();
    clearInterval(shippingSyncTimer);
    void stopMongoSyncWorker();
    server.close(() => {
      try {
        getDb().close();
      } catch {
        // already closed
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  console.error(JSON.stringify({ level: 'error', msg: 'unhandled_rejection', error: String(reason) }));
});

main().catch((error) => {
  console.error(JSON.stringify({ level: 'error', msg: 'startup_failed', error: error instanceof Error ? error.message : String(error) }));
  process.exit(1);
});
