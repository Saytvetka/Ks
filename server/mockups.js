// Задачи на сборку макета (кнопка «Сборка М» и страница /makety).
import crypto from 'node:crypto';
import { query } from './db.js';
import { CITIES, NICHES } from './config.js';
import { CATEGORIES } from './scoringRules.js';
import { contactButtons } from './channels.js';
import { osmLink } from './sources/osm.js';
import { buildMakePrompt } from './prompt/buildMakePrompt.js';
import { loadPlace } from './places.js';
import { HttpError } from './errors.js';

export const TASK_STATUSES = { queued: 'в очереди', built: 'собран', error: 'ошибка' };
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Случайная строка из 12 символов [a-z0-9] — имя папки макета. */
export function makeSlug() {
  const bytes = crypto.randomBytes(12);
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Снимок карточки на момент постановки задачи. Дальнейшие правки места его не меняют. */
export function makeSnapshot(p, slug) {
  const niche = NICHES.find((n) => n.id === p.niche);
  const city = CITIES.find((c) => c.id === p.city);
  return {
    slug,
    name: p.name,
    niche_id: p.niche,
    niche: niche?.name || p.niche,
    city: city?.name || p.city,
    address: [p.street, p.housenumber].filter(Boolean).join(', ') || null,
    phone: p.channels?.phone || null,
    hours: p.opening_hours || null,
    rating: null,
    rating_count: null,
    reviews: [],
    prices: [],
    services: [],
    website: p.website || null,
    channels: contactButtons(p).map((b) => ({ id: b.id, label: b.label, value: b.value, href: b.href })),
    mode: CATEGORIES[p.category].label,
    osm_link: osmLink(p.osm_type, p.osm_id),
    source: 'OpenStreetMap (© OpenStreetMap contributors)',
    taken_at: new Date().toISOString(),
  };
}

function view(t) {
  const s = t.card_snapshot;
  return {
    id: Number(t.id), placeId: t.place_id ? Number(t.place_id) : null, slug: t.slug,
    name: s.name, niche: s.niche, city: s.city, mode: t.mode,
    status: t.status, statusLabel: TASK_STATUSES[t.status], mockupUrl: t.mockup_url,
    createdAt: t.created_at, updatedAt: t.updated_at,
  };
}

/** Кнопка «Сборка М». Если задача «в очереди» уже есть — возвращает её (existing=true). */
export async function createTask(placeId) {
  const p = await loadPlace(placeId);
  if (!p.category) throw new HttpError(400, 'У записи нет категории: сборка макета доступна для «создание сайта», «создание визитки», «доработка»');
  const existing = await query(`SELECT * FROM mockup_tasks WHERE place_id = $1 AND status = 'queued' ORDER BY id LIMIT 1`, [placeId]);
  if (existing.rowCount) return { existing: true, task: { ...view(existing.rows[0]), prompt: existing.rows[0].prompt_text }, warnings: [] };
  const slug = makeSlug();
  const snapshot = makeSnapshot(p, slug);
  const { text, warnings } = buildMakePrompt(snapshot);
  try {
    const r = await query(`INSERT INTO mockup_tasks (place_id, card_snapshot, slug, mode, status, prompt_text)
      VALUES ($1, $2, $3, $4, 'queued', $5) RETURNING *`, [placeId, JSON.stringify(snapshot), slug, snapshot.mode, text]);
    return { existing: false, task: { ...view(r.rows[0]), prompt: text }, warnings };
  } catch (e) {
    // Две одновременные кнопки: уникальный индекс не дал создать вторую задачу.
    if (e.code === '23505') return createTask(placeId);
    throw e;
  }
}

export async function listTasks(status) {
  if (status && !TASK_STATUSES[status]) throw new HttpError(400, 'Неизвестный статус задачи');
  const r = await query(`SELECT * FROM mockup_tasks WHERE ($1::text IS NULL OR status = $1) ORDER BY created_at DESC, id DESC`, [status || null]);
  return r.rows.map(view);
}

async function load(id) {
  const r = await query('SELECT * FROM mockup_tasks WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Задача не найдена');
  return r.rows[0];
}

export async function getTask(id) {
  const t = await load(id);
  return { ...view(t), prompt: t.prompt_text };
}

/** Проверяет адрес макета: только https://. Пустая строка — адреса нет. */
export function validateMockupUrl(raw) {
  const v = String(raw ?? '').trim();
  if (!v) return null;
  let u;
  try { u = new URL(v); } catch { throw new HttpError(400, 'Адрес макета записан с ошибкой'); }
  if (u.protocol !== 'https:') throw new HttpError(400, 'Адрес макета должен начинаться с https://');
  return u.href;
}

/** Ручная смена статуса и адреса. «Собран» без адреса запрещён. */
export async function updateTask(id, input) {
  const t = await load(id);
  const status = input.status ?? t.status;
  if (!TASK_STATUSES[status]) throw new HttpError(400, 'Неизвестный статус задачи');
  const url = 'mockupUrl' in input ? validateMockupUrl(input.mockupUrl) : t.mockup_url;
  if (status === 'built' && !url) throw new HttpError(400, 'Статус «собран» нельзя поставить без адреса макета (https://…)');
  if (status === 'queued' && t.status !== 'queued' && t.place_id) {
    const other = await query(`SELECT id FROM mockup_tasks WHERE place_id = $1 AND status = 'queued' AND id <> $2`, [t.place_id, id]);
    if (other.rowCount) throw new HttpError(409, `У этого заведения уже есть задача в очереди (№${other.rows[0].id})`);
  }
  const changed = status !== t.status || url !== t.mockup_url;
  if (changed) await query('UPDATE mockup_tasks SET status = $2, mockup_url = $3, updated_at = now() WHERE id = $1', [id, status, url]);
  return { changed, task: { ...view({ ...t, status, mockup_url: url }), prompt: t.prompt_text } };
}

export async function deleteTask(id) {
  const r = await query('DELETE FROM mockup_tasks WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Задача не найдена или уже удалена');
  return { deleted: true };
}
