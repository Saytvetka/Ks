// Категория и оценка вероятности покупки 0–100 с разбивкой по признакам.
import { POINTS, RULES } from './scoringRules.js';

/**
 * Считает категорию и оценку.
 * @param {object} p запись места: channels, website, opening_hours, street, siteCheck, chain
 * @returns {{category: 'site'|'card'|'upgrade'|null, score: number|null, breakdown: {label: string, points: number}[], reason?: string}}
 */
export function score(p) {
  const ch = p.channels || {};
  const extra = ['whatsapp', 'telegram', 'instagram', 'vk'].filter((k) => ch[k]);
  const channelCount = extra.length + (ch.phone ? 1 : 0);
  const check = p.siteCheck;

  let category;
  const breakdown = [];
  if (!p.website) {
    category = channelCount >= RULES.SITE_MIN_CHANNELS ? 'site' : 'card';
    breakdown.push({ label: category === 'site' ? `сайта нет, каналов связи: ${channelCount}` : 'сайта нет', points: POINTS.base[category] });
  } else if (p.chain) {
    return { category: null, score: null, breakdown: [], reason: 'похоже на сеть: один сайт у нескольких точек' };
  } else if (!check) {
    return { category: null, score: null, breakdown: [], reason: 'сайт не проверен' };
  } else if (check.status === 'blocked') {
    return { category: null, score: null, breakdown: [], reason: check.error };
  } else if (check.status === 'unreachable') {
    category = 'upgrade';
    breakdown.push({ label: 'сайт есть', points: POINTS.base.upgrade });
    breakdown.push({ label: `сайт не открывается (${check.error})`, points: POINTS.siteUnreachable });
  } else if (check.signals.length >= RULES.UPGRADE_MIN_SIGNALS) {
    category = 'upgrade';
    breakdown.push({ label: 'сайт есть, признаки старой визитки', points: POINTS.base.upgrade });
    for (const s of check.signals) breakdown.push({ label: s.label, points: POINTS.siteSignal });
  } else {
    return {
      category: null, score: null, breakdown: [],
      reason: check.signals.length ? `сайт в порядке (признаков: ${check.signals.length})` : 'сайт в порядке',
    };
  }

  if (ch.phone) breakdown.push({ label: 'есть телефон', points: POINTS.phone });
  if (channelCount === 0) breakdown.push({ label: 'в OSM нет ни одного контакта, только адрес', points: POINTS.noContacts });
  if (extra.length) {
    breakdown.push({ label: `соцсети и мессенджеры: ${extra.length}`, points: Math.min(extra.length * POINTS.extraChannel, POINTS.extraChannelMax) });
  }
  if (p.opening_hours) breakdown.push({ label: 'указаны часы работы', points: POINTS.openingHours });
  if (p.street) breakdown.push({ label: 'указан адрес', points: POINTS.address });

  const total = breakdown.reduce((s, b) => s + b.points, 0);
  return { category, score: Math.max(0, Math.min(100, total)), breakdown };
}
