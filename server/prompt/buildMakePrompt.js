// Сборка промта для Claude Code из шаблона prompts/maket_template.md.
// Текст промта живёт только в шаблоне; здесь — подстановка плейсхолдеров.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../config.js';

export const PLACEHOLDERS = ['slug', 'name', 'niche', 'city', 'address', 'phone', 'hours', 'rating', 'channels',
  'osm_link', 'mode', 'data_json', 'niche_hints'];

const NONE = 'нет в данных';

export function templatePath() {
  return path.join(ROOT, 'prompts', 'maket_template.md');
}

export function nicheHintsPath(nicheId) {
  return path.join(ROOT, 'prompts', 'niches', `${nicheId}.md`);
}

/**
 * Собирает текст промта по снимку карточки.
 * @param {object} snapshot снимок карточки (см. mockups.js → makeSnapshot)
 * @param {{template?: string}} [opts] шаблон для тестов; по умолчанию читается файл
 * @returns {{text: string, warnings: string[]}}
 */
export function buildMakePrompt(snapshot, opts = {}) {
  const warnings = [];
  const template = opts.template ?? readFileSync(templatePath(), 'utf8');
  let hints = opts.nicheHints;
  if (hints === undefined) {
    const p = nicheHintsPath(snapshot.niche_id);
    if (existsSync(p)) hints = readFileSync(p, 'utf8').trim();
    else {
      hints = 'Особенности ниши не описаны. Опирайся только на данные компании.';
      warnings.push(`Нет файла prompts/niches/${snapshot.niche_id}.md: в промт ушла строка «особенности ниши не описаны».`);
    }
  }
  const channels = (snapshot.channels || []).map((c) => `- ${c.label}: ${c.href}`).join('\n') || NONE;
  const values = {
    slug: snapshot.slug,
    name: snapshot.name,
    niche: snapshot.niche,
    city: snapshot.city,
    address: snapshot.address || NONE,
    phone: snapshot.phone || NONE,
    hours: snapshot.hours || NONE,
    rating: snapshot.rating == null ? NONE : `${snapshot.rating} (оценок: ${snapshot.rating_count ?? NONE})`,
    channels,
    osm_link: snapshot.osm_link,
    mode: snapshot.mode,
    data_json: JSON.stringify(snapshot, null, 2),
    niche_hints: hints,
  };
  const unknown = new Set();
  const text = template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, key) => {
    if (!(key in values)) { unknown.add(key); return m; }
    return String(values[key]);
  });
  if (unknown.size) throw new Error(`В шаблоне промта неизвестные плейсхолдеры: ${[...unknown].join(', ')}`);
  return { text, warnings };
}
