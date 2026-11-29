// Источник OpenStreetMap: город через Nominatim, объекты через Overpass.
// Правила сервисов: не чаще раза в секунду, ответы в кэше, одинаковый запрос не чаще раза в сутки.
import { env } from '../config.js';
import { cached, DAY_MS } from '../cache.js';
import { headers, throttled } from '../http.js';
import { HttpError } from '../errors.js';
import { channelsFromTags } from '../channels.js';

/** Находит город в Nominatim. Ответ кэшируется на 30 дней. */
export async function findCity(city) {
  const params = new URLSearchParams({ city: city.name, country: city.country || 'ru', format: 'jsonv2', limit: '5' });
  const url = `${env.nominatimUrl}/search?${params}`;
  const { body } = await cached(`nominatim:${url}`, 30 * DAY_MS, async () => {
    const res = await throttled('nominatim', () => fetch(url, { headers: headers(), signal: AbortSignal.timeout(20_000) }));
    if (!res.ok) throw new HttpError(502, `Nominatim ответил кодом ${res.status} при поиске города «${city.name}»`);
    return res.json();
  });
  const hit = body.find((x) => x.osm_type === 'relation') || body[0];
  if (!hit || !Array.isArray(hit.boundingbox)) throw new HttpError(502, `Nominatim не нашёл город «${city.name}». Проверь название в cities.json`);
  const [south, north, west, east] = hit.boundingbox.map(Number);
  return { osmType: hit.osm_type, osmId: hit.osm_id, displayName: hit.display_name, bbox: { south, west, north, east } };
}

/** Собирает запрос Overpass по рамке города. Запрос по области города серверы Overpass часто не успевают выполнить. */
export function buildOverpassQuery(selectors, bbox) {
  const b = [bbox.south, bbox.west, bbox.north, bbox.east].map((x) => x.toFixed(4)).join(',');
  return `[out:json][timeout:60];(${selectors.map((s) => `nwr${s}(${b});`).join('')});out center tags;`;
}

async function overpassRequest(q) {
  const errors = [];
  const attempts = [...env.overpassUrls, ...env.overpassUrls];
  for (const [i, base] of attempts.entries()) {
    if (i === env.overpassUrls.length) await new Promise((r) => setTimeout(r, 5000));
    try {
      const res = await throttled('overpass', () => fetch(base, {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/x-www-form-urlencoded' }),
        body: new URLSearchParams({ data: q }),
        signal: AbortSignal.timeout(90_000),
      }));
      if (!res.ok) { errors.push(`${new URL(base).host}: код ${res.status}`); continue; }
      const json = await res.json();
      if (!Array.isArray(json.elements)) { errors.push(`${new URL(base).host}: ответ без списка объектов`); continue; }
      if (json.remark && /runtime error|timed out/i.test(json.remark)) { errors.push(`${new URL(base).host}: ${json.remark}`); continue; }
      return json;
    } catch (e) {
      errors.push(`${new URL(base).host}: ${e.name === 'TimeoutError' ? 'нет ответа за 90 с' : e.message}`);
    }
  }
  throw new HttpError(502, 'OpenStreetMap (Overpass) не ответил. Попробуй ещё раз позже. Подробно: ' + errors.join('; '));
}

/**
 * Ищет заведения ниши в городе и возвращает нормализованные записи (не сырой ответ).
 * @returns {Promise<{places: object[], cached: boolean}>}
 */
export async function searchOsm(niche, city) {
  const area = await findCity(city);
  const q = buildOverpassQuery(niche.osm, area.bbox);
  const { body, cached: fromCache } = await cached(`overpass:${q}`, DAY_MS, () => overpassRequest(q));
  return { places: normalizeElements(body.elements, niche, city), cached: fromCache };
}

/** Правило ниши keep: объект остаётся, если подходит хотя бы одно правило. Без keep остаются все. */
export function keepByNiche(tags, niche) {
  if (!niche.keep || niche.keep.length === 0) return true;
  return niche.keep.some((k) => {
    const v = tags[k.tag];
    if (v === undefined) return false;
    return k.eq !== undefined ? v === k.eq : new RegExp(k.match, 'i').test(v);
  });
}

/** Превращает объекты OSM в записи агента. Объекты с другим addr:city отбрасываются (рамка шире города). */
export function normalizeElements(elements, niche, city) {
  const seen = new Set();
  const out = [];
  for (const e of elements) {
    const key = `${e.type}/${e.id}`;
    if (seen.has(key) || !e.tags) continue;
    seen.add(key);
    const t = e.tags;
    if (!keepByNiche(t, niche)) continue;
    const addrCity = t['addr:city'];
    if (addrCity && addrCity.trim().toLowerCase() !== city.name.toLowerCase()) continue;
    const { channels, website } = channelsFromTags(t);
    out.push({
      source: 'osm',
      osm_type: e.type,
      osm_id: e.id,
      niche: niche.id,
      city: city.id,
      name: (t.name || t['name:ru'] || t.brand || t.operator || '').trim() || `Без названия (${niche.name.toLowerCase()})`,
      street: t['addr:street'] || null,
      housenumber: t['addr:housenumber'] || null,
      opening_hours: t.opening_hours || null,
      channels,
      website,
    });
  }
  return out;
}

export function osmLink(type, id) {
  return `https://www.openstreetmap.org/${type}/${id}`;
}
