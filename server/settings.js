// Настройки владельца в базе: фильтры поиска и фон.
import { query } from './db.js';
import { AMOUNTS, CITIES, DEFAULT_FILTERS, NICHES, SOURCES } from './config.js';
import { HttpError } from './errors.js';

async function get(key, fallback) {
  const r = await query('SELECT value FROM settings WHERE key = $1', [key]);
  return r.rowCount ? r.rows[0].value : fallback;
}

async function set(key, value) {
  await query(`INSERT INTO settings (key, value) VALUES ($1, $2)
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [key, JSON.stringify(value)]);
}

/** Сохранённые фильтры. Значения, которых больше нет в справочниках, заменяются стартовыми. */
export async function getFilters() {
  const f = { ...DEFAULT_FILTERS, ...(await get('filters', {})) };
  if (!NICHES.some((n) => n.id === f.niche)) f.niche = DEFAULT_FILTERS.niche;
  if (!CITIES.some((c) => c.id === f.city)) f.city = DEFAULT_FILTERS.city;
  if (!AMOUNTS.includes(f.amount)) f.amount = DEFAULT_FILTERS.amount;
  f.sources = (Array.isArray(f.sources) ? f.sources : []).filter((s) => SOURCES.some((x) => x.id === s && x.available));
  if (f.sources.length === 0) f.sources = ['osm'];
  return f;
}

/** Проверяет фильтры. Возвращает нормализованный объект или бросает HttpError 400 с текстом для страницы. */
export function validateFilters(input) {
  const errors = [];
  if (!NICHES.some((n) => n.id === input?.niche)) errors.push('Выбери нишу из списка');
  if (!CITIES.some((c) => c.id === input?.city)) errors.push('Выбери город из списка');
  const amount = Number(input?.amount);
  if (!AMOUNTS.includes(amount)) errors.push('Количество должно быть одним из: ' + AMOUNTS.join(', '));
  const sources = Array.isArray(input?.sources) ? input.sources : [];
  for (const s of sources) {
    const src = SOURCES.find((x) => x.id === s);
    if (!src) errors.push(`Неизвестный источник: ${s}`);
    else if (!src.available) errors.push(`${src.name} пока не подключён (скоро)`);
  }
  if (sources.length === 0) errors.push('Включи хотя бы один источник');
  if (errors.length) throw new HttpError(400, errors.join('. '));
  return { niche: input.niche, city: input.city, amount, sources: [...new Set(sources)] };
}

/** Сохраняет фильтры. changed=false, если сохранённое значение не отличалось. */
export async function saveFilters(input) {
  const filters = validateFilters(input);
  const before = await getFilters();
  await set('filters', filters);
  return { filters, changed: JSON.stringify(before) !== JSON.stringify(filters) };
}

export async function getTheme() {
  return (await get('theme', 'light')) === 'dark' ? 'dark' : 'light';
}

export async function saveTheme(theme) {
  if (theme !== 'light' && theme !== 'dark') throw new HttpError(400, 'Фон может быть только белым или чёрным');
  const before = await getTheme();
  await set('theme', theme);
  return { theme, changed: before !== theme };
}
