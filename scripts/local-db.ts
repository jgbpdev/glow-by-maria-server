/**
 * Starts a local PostgreSQL server for development – no installation needed.
 * Data is kept in backend/.pgdata. Leave this running in its own terminal.
 *
 *   npm run db:local
 *
 * For production use a real PostgreSQL (Neon, Supabase, Railway, VPS…) and
 * just change DATABASE_URL in .env.
 */
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(__dirname, '..', '.pgdata');
const firstRun = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'glow',
  password: 'glow',
  port: 5433,
  persistent: true,
  // UTF-8 so Bangla text and the ৳ sign are stored correctly (Windows defaults to WIN1252)
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

async function main() {
  if (firstRun) {
    console.log('Initialising local PostgreSQL cluster…');
    await pg.initialise();
  }
  await pg.start();
  if (firstRun) await pg.createDatabase('glow_by_maria');
  console.log('\n  🐘 PostgreSQL running → postgresql://glow:glow@localhost:5433/glow_by_maria');
  console.log('     Keep this terminal open. Press Ctrl+C to stop.\n');
}

const stop = async () => {
  await pg.stop().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

main().catch(async (err) => {
  console.error(err);
  await pg.stop().catch(() => {});
  process.exit(1);
});
