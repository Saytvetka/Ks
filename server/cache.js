// Кэш ответов внешних API в базе: одинаковый запрос не повторяется чаще, чем раз в ttl.
import { query } from './db.js';

export const DAY_MS = 86400_000;

/** Возвращает { body, cached }. Если свежей записи нет — вызывает fetcher и сохраняет ответ. */
export async function cached(key, ttlMs, fetcher) {
  const r = await query('SELECT body, fetched_at FROM api_cache WHERE key = $1', [key]);
  if (r.rowCount && Date.now() - new Date(r.rows[0].fetched_at).getTime() < ttlMs) {
    return { body: r.rows[0].body, cached: true };
  }
  const body = await fetcher();
  await query(`INSERT INTO api_cache (key, body, fetched_at) VALUES ($1, $2, now())
    ON CONFLICT (key) DO UPDATE SET body = EXCLUDED.body, fetched_at = now()`, [key, JSON.stringify(body)]);
  return { body, cached: false };
}

/** Удаляет записи старше 30 дней: кэш не становится собственной копией OSM. */
export async function purgeOld() {
  await query("DELETE FROM api_cache WHERE fetched_at < now() - interval '30 days'");
}
