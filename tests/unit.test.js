import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../server/scoring.js';
import { analyzeHtml, footerYear, internalLinks } from '../server/check/siteCheck.js';
import { channelLink, channelsFromTags, contactButtons } from '../server/channels.js';
import { buildOverpassQuery, normalizeElements } from '../server/sources/osm.js';
import { buildMakePrompt, PLACEHOLDERS } from '../server/prompt/buildMakePrompt.js';
import { makeSlug, makeSnapshot, validateMockupUrl } from '../server/mockups.js';
import { checkPassword, makePasswordHash } from '../server/auth.js';
import { validateFilters } from '../server/settings.js';
import { readFileSync } from 'node:fs';

test('категории по правилам v1', () => {
  assert.equal(score({ channels: { phone: '1', vk: 'x' } }).category, 'site');
  assert.equal(score({ channels: { phone: '1' } }).category, 'card');
  assert.equal(score({ channels: {} }).category, 'card');
  const old = { status: 'ok', signals: [{ id: 'no_https', label: 'a' }, { id: 'no_viewport', label: 'b' }] };
  assert.equal(score({ channels: {}, website: 'x.ru', siteCheck: old }).category, 'upgrade');
  const fine = { status: 'ok', signals: [{ id: 'no_https', label: 'a' }] };
  assert.equal(score({ channels: {}, website: 'x.ru', siteCheck: fine }).category, null);
  assert.equal(score({ channels: {}, website: 'x.ru', siteCheck: { status: 'unreachable', error: 'e', signals: [] } }).category, 'upgrade');
  assert.equal(score({ channels: {}, website: 'x.ru', siteCheck: { status: 'blocked', error: 'e', signals: [] } }).category, null);
  assert.equal(score({ channels: {}, website: 'x.ru', chain: true, siteCheck: old }).category, null);
});

test('оценка 0–100 и разбивка складывается в оценку', () => {
  const r = score({ channels: { phone: '1', vk: 'a', telegram: 'b', whatsapp: 'c', instagram: 'd' }, opening_hours: 'x', street: 's' });
  assert.ok(r.score <= 100 && r.score >= 0);
  const none = score({ channels: {} });
  assert.equal(none.score, Math.max(0, none.breakdown.reduce((s, b) => s + b.points, 0)));
});

test('признаки старой визитки', () => {
  const html = '<html><body><p>Шиномонтаж</p><footer>© 2014</footer></body></html>';
  const a = analyzeHtml(html, 'http://old.ru/', new Date('2026-11-29'));
  const ids = a.signals.map((s) => s.id);
  for (const id of ['no_https', 'no_viewport', 'old_year', 'short_home', 'single_page']) assert.ok(ids.includes(id), id);
  const modern = `<html><head><meta name="viewport" content="width=device-width"></head><body>${'текст '.repeat(400)}
    <a href="/uslugi">У</a><a href="/ceny">Ц</a><a href="https://other.ru/">x</a><footer>© 2025</footer></body></html>`;
  assert.deepEqual(analyzeHtml(modern, 'https://new.ru/', new Date('2026-11-29')).signals, []);
  assert.equal(footerYear('<footer>2009–2023</footer>'), 2023);
  assert.deepEqual(internalLinks('<a href="/a">a</a><a href="tel:1">t</a><a href="#x">x</a><a href="/f.pdf">f</a>', 'https://s.ru/'), ['https://s.ru/a']);
});

test('каналы и ссылки', () => {
  const { channels, website } = channelsFromTags({ phone: '8 (8442) 12-34-56;+7 900', 'contact:vk': 'https://vk.com/shina', website: 'shina.ru' });
  assert.equal(channels.phone, '8 (8442) 12-34-56');
  assert.equal(website, 'shina.ru');
  assert.equal(channelLink('phone', channels.phone), 'tel:+788442123456'.replace('788442', '78442'));
  assert.equal(channelLink('whatsapp', '+7 900 111-22-33'), 'https://wa.me/79001112233');
  assert.equal(channelLink('telegram', '@shina34'), 'https://t.me/shina34');
  assert.equal(channelLink('vk', 'javascript:alert(1)'), 'https://vk.com/javascript%3Aalert(1)');
  assert.equal(channelLink('website', 'javascript:alert(1)'), null);
  const b = contactButtons({ channels: { phone: '89001112233' }, website: null });
  assert.deepEqual(b.map((x) => x.id), ['phone']);
});

test('OSM: запрос и нормализация', () => {
  const q = buildOverpassQuery(['["shop"="tyres"]'], { south: 1, west: 2, north: 3, east: 4 });
  assert.match(q, /nwr\["shop"="tyres"\]\(1\.0000,2\.0000,3\.0000,4\.0000\);/);
  const els = [
    { type: 'node', id: 1, tags: { shop: 'tyres', name: 'Шина', 'addr:street': 'ул. Мира', phone: '89001112233' } },
    { type: 'node', id: 1, tags: { shop: 'tyres', name: 'дубль' } },
    { type: 'way', id: 2, center: {}, tags: { shop: 'tyres', 'addr:city': 'Волжский' } },
    { type: 'way', id: 3, tags: { shop: 'tyres' } },
  ];
  const r = normalizeElements(els, { id: 'shinomontazh', name: 'Шиномонтаж' }, { id: 'volgograd', name: 'Волгоград' });
  assert.equal(r.length, 2);
  const niche = { id: 'n', name: 'Шиномонтаж', keep: [{ tag: 'shop', eq: 'tyres' }, { tag: 'name', match: 'шин' }] };
  const kept = normalizeElements([
    { type: 'node', id: 5, tags: { shop: 'car_repair', name: 'Автосервис' } },
    { type: 'node', id: 6, tags: { shop: 'car_repair', name: 'ШИНОМОНТАЖ 24' } },
  ], niche, { id: 'v', name: 'Волгоград' });
  assert.deepEqual(kept.map((x) => x.osm_id), [6]);
  assert.equal(r[1].name, 'Без названия (шиномонтаж)');
});

test('промт: все плейсхолдеры есть в шаблоне и подставляются', () => {
  const tpl = readFileSync(new URL('../prompts/maket_template.md', import.meta.url), 'utf8');
  for (const p of PLACEHOLDERS) assert.ok(tpl.includes(`{{${p}}}`), p);
  const place = { niche: 'shinomontazh', city: 'volgograd', name: 'Шина $& {{name}}', street: 'ул. Мира', housenumber: '5',
    channels: { phone: '89001112233' }, opening_hours: 'Mo-Su 09:00-19:00', category: 'card', osm_type: 'node', osm_id: 7 };
  const slug = makeSlug();
  assert.match(slug, /^[a-z0-9]{12}$/);
  const snap = makeSnapshot(place, slug);
  const { text, warnings } = buildMakePrompt(snap);
  assert.deepEqual(warnings, []);
  assert.ok(text.includes('Шина $& {{name}}'), 'спецсимволы в данных не ломают подстановку');
  assert.ok(!/\{\{(slug|mode|data_json|niche_hints|channels)\}\}/.test(text), 'все плейсхолдеры заменены');
  assert.ok(text.includes(`mockups/${slug}/`));
  assert.ok(text.includes('создание визитки'));
  assert.ok(text.includes('https://www.openstreetmap.org/node/7'));
  assert.throws(() => buildMakePrompt(snap, { template: '{{nope}}', nicheHints: '' }), /неизвестные плейсхолдеры/);
});

test('адрес макета только https', () => {
  assert.equal(validateMockupUrl(''), null);
  assert.equal(validateMockupUrl('https://a.ru/m'), 'https://a.ru/m');
  assert.throws(() => validateMockupUrl('http://a.ru'));
  assert.throws(() => validateMockupUrl('javascript:1'));
});

test('пароль и фильтры', () => {
  const h = makePasswordHash('секрет123');
  assert.ok(checkPassword('секрет123', h));
  assert.ok(!checkPassword('другой', h));
  assert.ok(!checkPassword('x', 'мусор'));
  assert.deepEqual(validateFilters({ niche: 'shinomontazh', city: 'volgograd', amount: 10, sources: ['osm'] }).amount, 10);
  assert.throws(() => validateFilters({ niche: 'shinomontazh', city: 'volgograd', amount: 7, sources: ['osm'] }));
  assert.throws(() => validateFilters({ niche: 'shinomontazh', city: 'volgograd', amount: 10, sources: ['2gis'] }), /скоро/);
});
