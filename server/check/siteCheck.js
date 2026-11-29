// Проверка сайта заведения: только признаки, содержимое не сохраняется.
// Не больше одного запроса в секунду на домен (throttled по имени хоста).
import { headers, throttled } from '../http.js';
import { RULES } from '../scoringRules.js';

const MAX_BYTES = 1_500_000;

async function readLimited(res) {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  const buf = new Uint8Array(Math.min(size, MAX_BYTES));
  let off = 0;
  for (const c of chunks) {
    const part = c.subarray(0, Math.max(0, buf.length - off));
    buf.set(part, off);
    off += part.length;
  }
  return buf;
}

function decode(bytes, contentType) {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 4096));
  const m = /charset=["']?([\w-]+)/i.exec(contentType || '') || /<meta[^>]+charset=["']?([\w-]+)/i.exec(head);
  try {
    return new TextDecoder(m ? m[1].toLowerCase() : 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

async function get(url, method = 'GET') {
  const host = new URL(url).host;
  return throttled(`site:${host}`, async () => {
    const res = await fetch(url, {
      method, redirect: 'follow', headers: headers({ Accept: 'text/html,*/*' }),
      signal: AbortSignal.timeout(RULES.SITE_TIMEOUT_MS),
    });
    return res;
  });
}

function reason(e) {
  if (e.name === 'TimeoutError') return `нет ответа за ${RULES.SITE_TIMEOUT_MS / 1000} с`;
  const c = e.cause?.code || e.code;
  if (c === 'ENOTFOUND') return 'домен не найден';
  if (c === 'ECONNREFUSED') return 'сервер отказал в соединении';
  if (c && /CERT|SSL|TLS/i.test(c)) return 'ошибка сертификата https';
  return c || e.message;
}

/** Текст страницы без тегов, скриптов и стилей — только для подсчёта длины. */
export function visibleTextLength(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim().length;
}

/** Самый свежий год в подвале (тег footer или последние 20% страницы). */
export function footerYear(html) {
  const m = /<footer[\s\S]*?<\/footer>/i.exec(html);
  const part = m ? m[0] : html.slice(Math.floor(html.length * 0.8));
  const text = part.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
  const years = [...text.matchAll(/(?:^|\D)((?:19|20)\d{2})(?!\d)/g)].map((x) => Number(x[1]))
    .filter((y) => y >= 1995 && y <= new Date().getFullYear() + 1);
  return years.length ? Math.max(...years) : null;
}

/** Внутренние ссылки страницы (без якорей, почты, телефонов и файлов). */
export function internalLinks(html, baseUrl) {
  const base = new URL(baseUrl);
  const out = new Set();
  for (const m of html.matchAll(/<a\s[^>]*href\s*=\s*["']([^"'#][^"']*)["']/gi)) {
    const href = m[1].trim();
    if (/^(mailto|tel|javascript|whatsapp|viber):/i.test(href)) continue;
    let u;
    try { u = new URL(href, base); } catch { continue; }
    if (u.host.replace(/^www\./, '') !== base.host.replace(/^www\./, '')) continue;
    if (/\.(jpe?g|png|gif|webp|svg|pdf|docx?|xlsx?|zip|rar|mp4)$/i.test(u.pathname)) continue;
    u.hash = '';
    if (u.href.replace(/\/$/, '') === base.href.replace(/\/$/, '')) continue;
    out.add(u.href);
  }
  return [...out];
}

/** Признаки по уже скачанной главной. Чистая функция — проверяется тестами. */
export function analyzeHtml(html, finalUrl, now = new Date()) {
  const signals = [];
  const isHttps = new URL(finalUrl).protocol === 'https:';
  if (!isHttps) signals.push({ id: 'no_https', label: 'нет https' });
  if (!/<meta[^>]+name\s*=\s*["']?viewport/i.test(html)) signals.push({ id: 'no_viewport', label: 'нет meta viewport (не подстроен под телефон)' });
  const year = footerYear(html);
  if (year && now.getFullYear() - year > RULES.OLD_YEAR_AGE) signals.push({ id: 'old_year', label: `год в подвале ${year}` });
  const textLength = visibleTextLength(html);
  if (textLength < RULES.SHORT_HOME_CHARS) signals.push({ id: 'short_home', label: `очень короткая главная (${textLength} знаков)` });
  const links = internalLinks(html, finalUrl);
  if (links.length <= RULES.SINGLE_PAGE_MAX_LINKS) signals.push({ id: 'single_page', label: 'одна страница' });
  return { signals, year, textLength, links };
}

/**
 * Проверяет сайт: код ответа, редиректы и признаки старой визитки.
 * @returns {Promise<object>} { status: 'ok'|'unreachable'|'blocked', url, finalUrl, httpStatus, redirected, signals, error? }
 */
export async function checkSite(rawUrl) {
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`).href;
  } catch {
    return { status: 'unreachable', url: rawUrl, error: 'адрес сайта записан с ошибкой', signals: [], checkedAt: new Date().toISOString() };
  }
  const result = { url, checkedAt: new Date().toISOString() };
  let res;
  let httpsBroken = false;
  try {
    res = await get(url);
  } catch (e) {
    // Если https сломан, пробуем http: сайт может работать, но без рабочего сертификата.
    if (url.startsWith('https://')) {
      try {
        res = await get(url.replace(/^https:/, 'http:'));
        httpsBroken = true;
      } catch { /* второй ответ тоже не получен — ниже вернём первую причину */ }
    }
    if (!res) return { ...result, status: 'unreachable', error: reason(e), signals: [] };
  }
  result.httpStatus = res.status;
  result.finalUrl = res.url || url;
  result.redirected = res.redirected || result.finalUrl !== url;
  if ([401, 403, 429].includes(res.status)) {
    res.body?.cancel().catch(() => {});
    return { ...result, status: 'blocked', error: `сайт не пускает автоматическую проверку (код ${res.status})`, signals: [] };
  }
  if (res.status >= 400) {
    res.body?.cancel().catch(() => {});
    return { ...result, status: 'unreachable', error: `код ответа ${res.status}`, signals: [] };
  }
  const html = decode(await readLimited(res), res.headers.get('content-type'));
  const a = analyzeHtml(html, result.finalUrl);
  if (httpsBroken && !a.signals.some((s) => s.id === 'no_https')) a.signals.unshift({ id: 'no_https', label: 'нет рабочего https' });

  let broken = 0;
  const checked = a.links.slice(0, RULES.BROKEN_LINKS_TO_CHECK);
  for (const link of checked) {
    try {
      const r = await get(link);
      r.body?.cancel().catch(() => {});
      if (r.status >= 400) broken += 1;
    } catch {
      broken += 1;
    }
  }
  if (broken > 0) a.signals.push({ id: 'broken_links', label: `битые ссылки: ${broken} из ${checked.length} проверенных` });
  return {
    ...result, status: 'ok', signals: a.signals, year: a.year, textLength: a.textLength,
    internalLinks: a.links.length, linksChecked: checked.length, brokenLinks: broken,
  };
}
