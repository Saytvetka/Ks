// Задачи поиска. Статус каждой задачи хранится в базе, а не в памяти сервера.
import { query, tx } from './db.js';
import { CITIES, NICHES } from './config.js';
import { ADAPTERS } from './sources/index.js';
import { checkSite } from './check/siteCheck.js';
import { score } from './scoring.js';
import { RULES } from './scoringRules.js';
import { HttpError } from './errors.js';
import { validateFilters } from './settings.js';

const ACTIVE = ['queued', 'running'];
const DAY_MS = 86400_000;

/** При старте сервера: незавершённые задачи помечаются ошибкой, чтобы их можно было повторить. */
export async function failInterruptedJobs() {
  const r = await query(`UPDATE search_jobs SET status = 'error', updated_at = now(), finished_at = now(),
      error = 'Сервер перезапустился во время поиска, задача прервана. Нажми «Повторить».'
    WHERE status = ANY($1) RETURNING id`, [ACTIVE]);
  if (r.rowCount) console.log('Прерванные задачи помечены ошибкой:', r.rows.map((x) => x.id).join(', '));
}

export function jobView(row) {
  if (!row) return null;
  const niche = NICHES.find((n) => n.id === row.niche);
  const city = CITIES.find((c) => c.id === row.city);
  return {
    id: Number(row.id), status: row.status, stage: row.stage, progress: row.progress, error: row.error,
    summary: row.summary, niche: niche?.name || row.niche, city: city?.name || row.city, amount: row.amount,
    createdAt: row.created_at, finishedAt: row.finished_at,
  };
}

export async function getJob(id) {
  const r = await query('SELECT * FROM search_jobs WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Задача поиска не найдена');
  return jobView(r.rows[0]);
}

export async function latestJob() {
  const r = await query('SELECT * FROM search_jobs ORDER BY id DESC LIMIT 1');
  return jobView(r.rows[0]);
}

/** Создаёт задачу и запускает её. Если уже идёт поиск — возвращает его с active=true. */
export async function startSearch(filters) {
  const f = validateFilters(filters);
  const active = await query('SELECT * FROM search_jobs WHERE status = ANY($1) ORDER BY id DESC LIMIT 1', [ACTIVE]);
  if (active.rowCount) return { job: jobView(active.rows[0]), alreadyRunning: true };
  const r = await query(`INSERT INTO search_jobs (niche, city, amount, sources, status, stage)
    VALUES ($1, $2, $3, $4, 'queued', 'В очереди') RETURNING *`, [f.niche, f.city, f.amount, JSON.stringify(f.sources)]);
  const job = r.rows[0];
  runJob(job.id).catch((e) => console.error('Задача поиска упала:', e));
  return { job: jobView(job), alreadyRunning: false };
}

/** Повтор задачи с теми же параметрами (новая задача). */
export async function retryJob(id) {
  const r = await query('SELECT * FROM search_jobs WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Задача поиска не найдена');
  const j = r.rows[0];
  if (ACTIVE.includes(j.status)) return { job: jobView(j), alreadyRunning: true };
  return startSearch({ niche: j.niche, city: j.city, amount: j.amount, sources: j.sources });
}

async function setStage(id, stage, progress, extra = {}) {
  await query(`UPDATE search_jobs SET stage = $2, progress = $3, status = COALESCE($4, status), updated_at = now() WHERE id = $1`,
    [id, stage, progress, extra.status || null]);
}

async function mapPool(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

const hostOf = (w) => {
  try { return new URL(/^https?:\/\//i.test(w) ? w : `http://${w}`).host.replace(/^www\./, '').toLowerCase(); } catch { return null; }
};

export async function runJob(id) {
  const r = await query('SELECT * FROM search_jobs WHERE id = $1', [id]);
  const job = r.rows[0];
  try {
    const niche = NICHES.find((n) => n.id === job.niche);
    const city = CITIES.find((c) => c.id === job.city);
    if (!niche || !city) throw new HttpError(400, 'Ниша или город из задачи больше не существуют в niches.json / cities.json');

    await setStage(id, `Ищу «${niche.name}» в городе ${city.name} (OpenStreetMap)`, 5, { status: 'running' });
    let candidates = [];
    let fromCache = false;
    for (const src of job.sources) {
      const res = await ADAPTERS[src](niche, city);
      candidates = candidates.concat(res.places);
      fromCache = fromCache || res.cached;
    }

    // Один сайт у нескольких точек — сеть, им сайт обычно не продать.
    const hostCount = new Map();
    for (const c of candidates) {
      const h = c.website && hostOf(c.website);
      if (h) hostCount.set(h, (hostCount.get(h) || 0) + 1);
    }
    for (const c of candidates) {
      const h = c.website && hostOf(c.website);
      c.chain = Boolean(h && hostCount.get(h) > 1);
    }

    // Свежие проверки (моложе суток) берём из базы, остальные сайты проверяем по одному разу на домен.
    const prev = await query(`SELECT osm_type, osm_id, website, site_check FROM places
      WHERE niche = $1 AND site_check IS NOT NULL`, [niche.id]);
    const prevChecks = new Map();
    for (const row of prev.rows) {
      const at = row.site_check?.checkedAt && new Date(row.site_check.checkedAt).getTime();
      if (at && Date.now() - at < DAY_MS) prevChecks.set(row.website, row.site_check);
    }
    const toCheck = new Map();
    for (const c of candidates) {
      if (!c.website) continue;
      if (prevChecks.has(c.website)) { c.siteCheck = prevChecks.get(c.website); continue; }
      if (!toCheck.has(c.website)) toCheck.set(c.website, []);
      toCheck.get(c.website).push(c);
    }
    const sites = [...toCheck.keys()].slice(0, RULES.MAX_SITES_PER_SEARCH);
    const skippedSites = toCheck.size - sites.length;
    let done = 0;
    await setStage(id, sites.length ? `Проверяю сайты: 0 из ${sites.length}` : 'Сайтов для проверки нет', 20);
    await mapPool(sites, 4, async (site) => {
      const check = await checkSite(site);
      for (const c of toCheck.get(site)) c.siteCheck = check;
      done += 1;
      await setStage(id, `Проверяю сайты: ${done} из ${sites.length}`, 20 + Math.round((done / sites.length) * 65));
    });

    await setStage(id, 'Считаю оценку', 90);
    const scored = candidates.map((c) => ({ ...c, ...score(c) }));
    const fit = scored.filter((c) => c.category).sort((a, b) => b.score - a.score);
    const top = fit.slice(0, job.amount);
    const topKeys = new Set(top.map((c) => `${c.osm_type}/${c.osm_id}`));

    const resultIds = await tx(async (client) => {
      const ids = [];
      for (const c of scored) {
        const inTop = topKeys.has(`${c.osm_type}/${c.osm_id}`);
        const row = await client.query(`INSERT INTO places (source, osm_type, osm_id, niche, city, name, street, housenumber,
            opening_hours, channels, website, site_check, category, score, score_breakdown, in_results, last_job_id, updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17, now())
          ON CONFLICT (source, osm_type, osm_id, niche) DO UPDATE SET
            city = EXCLUDED.city, name = EXCLUDED.name, street = EXCLUDED.street, housenumber = EXCLUDED.housenumber,
            opening_hours = EXCLUDED.opening_hours, channels = EXCLUDED.channels, website = EXCLUDED.website,
            site_check = EXCLUDED.site_check, category = EXCLUDED.category, score = EXCLUDED.score,
            score_breakdown = EXCLUDED.score_breakdown,
            in_results = places.in_results OR EXCLUDED.in_results,
            last_job_id = CASE WHEN EXCLUDED.in_results THEN EXCLUDED.last_job_id ELSE places.last_job_id END,
            updated_at = now()
          RETURNING id`,
        [c.source, c.osm_type, c.osm_id, c.niche, c.city, c.name, c.street, c.housenumber, c.opening_hours,
          JSON.stringify(c.channels), c.website, c.siteCheck ? JSON.stringify({ ...c.siteCheck, chain: c.chain }) : null,
          c.category, c.score, JSON.stringify(c.breakdown), inTop, inTop ? id : null]);
        if (inTop) ids.push(Number(row.rows[0].id));
      }
      return ids;
    });

    const summary = {
      candidates: candidates.length,
      withWebsite: candidates.filter((c) => c.website).length,
      sitesChecked: sites.length,
      sitesSkipped: skippedSites,
      unreachable: candidates.filter((c) => c.siteCheck?.status === 'unreachable').length,
      fit: fit.length,
      shown: top.length,
      requested: job.amount,
      noContacts: candidates.filter((c) => !c.website && Object.keys(c.channels).length === 0).length,
      osmFromCache: fromCache,
    };
    await query(`UPDATE search_jobs SET status = 'done', stage = 'Готово', progress = 100, summary = $2,
      result_place_ids = $3, updated_at = now(), finished_at = now() WHERE id = $1`, [id, JSON.stringify(summary), JSON.stringify(resultIds)]);
  } catch (e) {
    console.error(`Поиск ${id}:`, e);
    await query(`UPDATE search_jobs SET status = 'error', error = $2, updated_at = now(), finished_at = now() WHERE id = $1`,
      [id, e instanceof HttpError ? e.message : `Непредвиденная ошибка: ${e.message}`]);
  }
}
