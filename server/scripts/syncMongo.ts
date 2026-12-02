import { pathToFileURL } from 'node:url';
import { env } from '../env.js';
import { closeDb, initDb } from '../db.js';
import { buildMongoSnapshots, stopMongoSyncWorker, syncAllToMongo } from '../lib/mongoSync.js';

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const db = initDb(env.databasePath);
  try {
    if (dryRun) {
      const snapshots = buildMongoSnapshots(db);
      const summary = Object.fromEntries(Object.entries(snapshots).map(([k, v]) => [k, v.length]));
      console.log(JSON.stringify({ ok: true, mode: 'dry-run', dbName: env.mongodb.dbName, counts: summary }, null, 2));
      return;
    }

    if (!env.mongodb.configured) {
      console.error(
        JSON.stringify({
          ok: false,
          error: 'MONGODB_URI is not set. Add MONGODB_URI and MONGODB_DB_NAME=dearhills to your .env file first.',
        }),
      );
      process.exitCode = 1;
      return;
    }

    const status = await syncAllToMongo(db, { force: true, reason: 'cli' });
    console.log(JSON.stringify({ ok: status.connected && !status.lastError, status }, null, 2));
    if (!status.connected || status.lastError) {
      process.exitCode = 1;
    }
  } finally {
    await stopMongoSyncWorker();
    closeDb();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
