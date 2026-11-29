// Подключение к Postgres (Supabase) и миграции.
import pg from 'pg';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { env, ROOT } from './config.js';

let pool;

/** Пул подключений. Без DATABASE_URL сервер не стартует. */
export function getPool() {
  if (!pool) {
    if (!env.databaseUrl) throw new Error('Не задана переменная DATABASE_URL (адрес базы Supabase)');
    pool = new pg.Pool({
      connectionString: env.databaseUrl,
      ssl: env.databaseSsl ? { rejectUnauthorized: false } : false,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    pool.on('error', (e) => console.error('Ошибка соединения с базой:', e.message));
  }
  return pool;
}

export function query(text, params) {
  return getPool().query(text, params);
}

/** Выполняет fn(client) в транзакции. */
export async function tx(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const r = await fn(client);
    await client.query('COMMIT');
    return r;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** Применяет новые файлы из server/migrations по порядку имён. Каждый файл — одна транзакция. */
export async function migrate() {
  const dir = path.join(ROOT, 'server', 'migrations');
  const files = readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  const client = await getPool().connect();
  try {
    await client.query('SELECT pg_advisory_lock(727001)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
    const done = new Set((await client.query('SELECT version FROM schema_migrations')).rows.map((r) => r.version));
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = readFileSync(path.join(dir, f), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [f]);
        await client.query('COMMIT');
        console.log('Миграция применена:', f);
      } catch (e) {
        await client.query('ROLLBACK');
        throw new Error(`Миграция ${f} не применилась: ${e.message}`);
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock(727001)').catch(() => {});
    client.release();
  }
}
