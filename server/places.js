// Список результатов, карточка, статусы и отметки контактов.
import { query } from './db.js';
import { CITIES, NICHES } from './config.js';
import { CATEGORIES, STATUSES } from './scoringRules.js';
import { CHANNELS, contactButtons } from './channels.js';
import { osmLink } from './sources/osm.js';
import { HttpError } from './errors.js';

const cityName = (id) => CITIES.find((c) => c.id === id)?.name || id;
const nicheName = (id) => NICHES.find((n) => n.id === id)?.name || id;

/** Строки списка: только места, попавшие в выдачу и с категорией; по убыванию оценки. */
export async function listPlaces({ category, showSkipped }) {
  if (category && !CATEGORIES[category]) throw new HttpError(400, 'Неизвестная категория');
  const r = await query(`SELECT id, name, category, score, status, niche, city FROM places
    WHERE in_results AND category IS NOT NULL
      AND ($1::text IS NULL OR category = $1)
      AND ($2 OR status <> 'skipped')
    ORDER BY score DESC, id`, [category || null, Boolean(showSkipped)]);
  const hidden = showSkipped ? 0 : Number((await query(`SELECT count(*) FROM places
    WHERE in_results AND category IS NOT NULL AND status = 'skipped' AND ($1::text IS NULL OR category = $1)`, [category || null])).rows[0].count);
  return {
    hiddenSkipped: hidden,
    items: r.rows.map((p) => ({
      id: Number(p.id), name: p.name, category: p.category, categoryLabel: CATEGORIES[p.category].label,
      score: p.score, status: p.status, statusLabel: STATUSES[p.status],
    })),
  };
}

async function loadPlace(id) {
  const r = await query('SELECT * FROM places WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Запись не найдена');
  return r.rows[0];
}

/** Полная карточка для страницы. */
export async function getCard(id) {
  const p = await loadPlace(id);
  const marks = await query('SELECT channel, contacted_on, answer FROM contact_marks WHERE place_id = $1', [id]);
  const byChannel = Object.fromEntries(marks.rows.map((m) => [m.channel, {
    contactedOn: m.contacted_on ? toDateString(m.contacted_on) : null, answer: m.answer,
  }]));
  const task = await query(`SELECT id, status FROM mockup_tasks WHERE place_id = $1 AND status = 'queued' LIMIT 1`, [id]);
  return {
    id: Number(p.id),
    name: p.name,
    niche: nicheName(p.niche),
    city: cityName(p.city),
    street: [p.street, p.housenumber].filter(Boolean).join(', ') || null,
    openingHours: p.opening_hours,
    category: p.category,
    categoryLabel: p.category ? CATEGORIES[p.category].label : null,
    offer: p.category ? CATEGORIES[p.category].offer : null,
    score: p.score,
    breakdown: p.score_breakdown || [],
    status: p.status,
    statusLabel: STATUSES[p.status],
    siteCheck: p.site_check ? {
      status: p.site_check.status, httpStatus: p.site_check.httpStatus ?? null, finalUrl: p.site_check.finalUrl ?? null,
      redirected: Boolean(p.site_check.redirected), error: p.site_check.error ?? null,
    } : null,
    buttons: contactButtons(p).map((b) => ({ ...b, mark: byChannel[b.id] || null })),
    osmLink: osmLink(p.osm_type, p.osm_id),
    queuedTaskId: task.rowCount ? Number(task.rows[0].id) : null,
  };
}

/** Меняет статус. changed=false, если статус уже был таким. */
export async function setStatus(id, status) {
  if (!STATUSES[status]) throw new HttpError(400, 'Неизвестный статус');
  const p = await loadPlace(id);
  if (p.status === status) return { changed: false, status, statusLabel: STATUSES[status] };
  await query('UPDATE places SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
  return { changed: true, status, statusLabel: STATUSES[status] };
}

function toDateString(d) {
  if (typeof d === 'string') return d.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Отметка владельца по каналу: contacted (true — сегодня, false — снять), answer ('yes'|'no'|null).
 * Поля, которых нет во входе, не меняются.
 */
export async function setContactMark(id, channel, input) {
  if (!CHANNELS.some((c) => c.id === channel)) throw new HttpError(400, 'Неизвестный канал связи');
  await loadPlace(id);
  const cur = (await query('SELECT contacted_on, answer FROM contact_marks WHERE place_id = $1 AND channel = $2', [id, channel])).rows[0];
  const before = { contactedOn: cur?.contacted_on ? toDateString(cur.contacted_on) : null, answer: cur?.answer || null };
  const next = { ...before };
  if ('contacted' in input) next.contactedOn = input.contacted ? (before.contactedOn || toDateString(new Date())) : null;
  if ('answer' in input) {
    if (input.answer !== null && input.answer !== 'yes' && input.answer !== 'no') throw new HttpError(400, 'Ответ может быть только «да» или «нет»');
    next.answer = input.answer;
  }
  if (next.answer && !next.contactedOn) next.contactedOn = toDateString(new Date());
  const changed = before.contactedOn !== next.contactedOn || before.answer !== next.answer;
  if (changed) {
    await query(`INSERT INTO contact_marks (place_id, channel, contacted_on, answer, updated_at) VALUES ($1,$2,$3,$4, now())
      ON CONFLICT (place_id, channel) DO UPDATE SET contacted_on = EXCLUDED.contacted_on, answer = EXCLUDED.answer, updated_at = now()`,
    [id, channel, next.contactedOn, next.answer]);
  }
  return { changed, mark: next };
}

export { loadPlace };
