// Переменные окружения и справочники (ниши, города, количества, источники).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const env = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSsl: process.env.DATABASE_SSL !== 'disable',
  passwordHash: (process.env.PASSWORD_HASH || '').trim(),
  production: process.env.NODE_ENV === 'production',
  userAgent: process.env.USER_AGENT || 'ks-client-search/2.0 (+https://github.com/Saytvetka/Ks)',
  overpassUrls: (process.env.OVERPASS_URLS ||
    'https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://maps.mail.ru/osm/tools/overpass/api/interpreter')
    .split(',').map((s) => s.trim()).filter(Boolean),
  nominatimUrl: process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org',
};

const SELECTOR_RE = /^(\[[^\[\]]+\])+$/;

function loadJson(name) {
  return JSON.parse(readFileSync(path.join(ROOT, name), 'utf8'));
}

/** Читает и проверяет niches.json. Ошибка в файле останавливает запуск с понятным текстом. */
export function loadNiches() {
  const list = loadJson('niches.json');
  if (!Array.isArray(list) || list.length === 0) throw new Error('niches.json: нужен непустой список ниш');
  for (const n of list) {
    if (!/^[a-z0-9_-]+$/.test(n.id || '')) throw new Error(`niches.json: у ниши "${n.name}" неверный id (латиница, цифры, - и _)`);
    if (!n.name) throw new Error(`niches.json: у ниши ${n.id} нет name`);
    if (!Array.isArray(n.osm) || n.osm.length === 0) throw new Error(`niches.json: у ниши ${n.id} нет списка тегов osm`);
    for (const s of n.osm) {
      if (!SELECTOR_RE.test(s)) throw new Error(`niches.json: у ниши ${n.id} неверный селектор OSM: ${s}`);
    }
    for (const k of n.keep || []) {
      if (!k.tag || (k.eq === undefined && k.match === undefined)) throw new Error(`niches.json: у ниши ${n.id} правило keep без tag и eq/match`);
      if (k.match !== undefined) {
        try { new RegExp(k.match, 'i'); } catch { throw new Error(`niches.json: у ниши ${n.id} неверное выражение match: ${k.match}`); }
      }
    }
  }
  return list;
}

/** Читает и проверяет cities.json. */
export function loadCities() {
  const list = loadJson('cities.json');
  if (!Array.isArray(list) || list.length === 0) throw new Error('cities.json: нужен непустой список городов');
  for (const c of list) {
    if (!/^[a-z0-9_-]+$/.test(c.id || '')) throw new Error(`cities.json: у города "${c.name}" неверный id`);
    if (!c.name) throw new Error(`cities.json: у города ${c.id} нет name`);
  }
  return list;
}

export const NICHES = loadNiches();
export const CITIES = loadCities();
export const AMOUNTS = [5, 10, 15, 20, 25, 30, 40, 50];
export const DEFAULT_AMOUNT = 10;

/** Источники. Активен только OSM; 2ГИС и Яндекс — заглушки «скоро». */
export const SOURCES = [
  { id: 'osm', name: 'OpenStreetMap', available: true },
  { id: '2gis', name: '2ГИС', available: false },
  { id: 'yandex', name: 'Яндекс Карты', available: false },
];

export const DEFAULT_FILTERS = {
  niche: NICHES[0].id,
  city: CITIES[0].id,
  amount: DEFAULT_AMOUNT,
  sources: ['osm'],
};
