// Внешние запросы: User-Agent проекта и очередь «не чаще раза в секунду» на каждый ключ.
import { env } from './config.js';

const queues = new Map();

/**
 * Выполняет fn не раньше, чем через minIntervalMs после окончания предыдущего вызова с тем же ключом.
 * Ключ — имя сервиса (overpass, nominatim) или домен проверяемого сайта.
 * @returns {Promise<*>} результат fn
 */
export function throttled(key, fn, minIntervalMs = 1000) {
  const prev = queues.get(key) || Promise.resolve(0);
  const result = prev.then(async (lastAt) => {
    const wait = lastAt + minIntervalMs - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    return fn();
  });
  queues.set(key, result.then(() => Date.now(), () => Date.now()));
  return result;
}

/** Заголовки для всех внешних запросов. */
export function headers(extra = {}) {
  return { 'User-Agent': env.userAgent, 'Accept-Language': 'ru', ...extra };
}
