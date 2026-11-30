// Проверка собранных сайтов кофеен в Chromium.
// Запуск: node proverka/check.mjs <папка_сайта> [<папка_сайта> ...]
// Каждая страница: 390 и 1280 px, со скриптами и без. Плюс сценарий формы.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PAGES = ['index.html', 'menu/index.html', 'predzakaz/index.html', 'prinyato.html'];
const BANNED = /пример|уточнить|заглушк|для разработчика|claude|клод|lorem/i;
const sites = process.argv.slice(2);
if (!sites.length) { console.error('укажите папки сайтов'); process.exit(2); }

const browser = await chromium.launch();
let fails = 0;
const fail = (where, msg) => { fails++; console.log(`  FAIL ${where}: ${msg}`); };

async function audit(page) {
  return page.evaluate(() => {
    const out = {};
    const de = document.documentElement;
    out.overflow = de.scrollWidth > de.clientWidth + 1 ? de.scrollWidth : 0;
    const wide = [];
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > de.clientWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'absolute') wide.push(el.tagName + '.' + el.className);
    });
    out.wide = wide.slice(0, 5);
    const small = [];
    document.querySelectorAll('a, button, input, textarea, label.opt').forEach(el => {
      if (el.closest('p, dd, li.row, .lead, blockquote, figcaption') && !el.matches('.btn, .icon-btn')) return; // ссылки внутри текста
      if (el.classList.contains('skip')) return;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || cs.visibility === 'hidden') return;
      if (el.type === 'radio') return;
      if (r.height < 47.5) small.push(`${el.tagName} "${(el.textContent || el.name || '').trim().slice(0, 30)}" ${Math.round(r.height)}px`);
    });
    out.small = small;
    const text = document.body.innerText;
    out.textLen = document.querySelector('main').innerText.trim().length;
    out.banned = (text.match(/пример|уточнить|заглушк|для разработчика|claude|клод|lorem/gi) || []);
    // все квадратные скобки — только внутри .ph
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('.ph, script, style, noscript').forEach(n => n.remove());
    out.loose = (clone.textContent.match(/[\[\]]/g) || []).length;
    out.phCount = document.querySelectorAll('.ph').length;
    out.phBare = [...document.querySelectorAll('.ph')].filter(p => getComputedStyle(p).backgroundColor === 'rgba(0, 0, 0, 0)').length;
    out.invisible = [...document.querySelectorAll('main h1, main h2, main p, main li')].filter(e => parseFloat(getComputedStyle(e).opacity) === 0).length;
    return out;
  });
}

for (const dir of sites) {
  const name = path.basename(dir);
  console.log(`== ${name}`);
  for (const rel of PAGES) {
    const file = path.resolve(dir, rel);
    const src = fs.readFileSync(file, 'utf8');
    if (!src.includes('<meta name="robots" content="noindex, nofollow">')) fail(rel, 'нет noindex');
    if (!src.includes('Макет для ')) fail(rel, 'нет плашки');
    if (/<(script|link|img|iframe)[^>]+(src|href)=["']https?:/i.test(src) || /url\(\s*['"]?https?:/i.test(src) || /@import/i.test(src)) fail(rel, 'внешний ресурс в коде');
    for (const width of [390, 1280]) {
      for (const js of [true, false]) {
        const where = `${rel} ${width}px ${js ? 'js' : 'nojs'}`;
        const ctx = await browser.newContext({ viewport: { width, height: 860 }, javaScriptEnabled: js });
        const page = await ctx.newPage();
        const errors = [], requests = [];
        page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
        page.on('pageerror', e => errors.push(String(e)));
        page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) requests.push(r.url()); });
        await page.goto(pathToFileURL(file).href);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(700);
        const a = await audit(page);
        if (errors.length) fail(where, 'консоль: ' + errors.join(' | '));
        if (requests.length) fail(where, 'запросы: ' + requests.join(' '));
        if (a.overflow) fail(where, `ширина ${a.overflow}px: ${a.wide.join(', ')}`);
        if (a.small.length) fail(where, 'кнопки ниже 48: ' + a.small.join('; '));
        if (a.textLen < 20) fail(where, 'мало текста');
        if (a.banned.length) fail(where, 'слова: ' + a.banned.join(','));
        if (a.loose) fail(where, `квадратных скобок вне подсветки: ${a.loose}`);
        if (a.phBare) fail(where, `заглушек без подсветки: ${a.phBare}`);
        if (a.invisible) fail(where, `невидимых блоков: ${a.invisible}`);
        await ctx.close();
      }
    }
  }
  // сценарий формы
  const ctx = await browser.newContext({ viewport: { width: 390, height: 860 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  const form = pathToFileURL(path.resolve(dir, 'predzakaz/index.html')).href;
  await page.goto(form);
  const visibleErr = async () => page.$$eval('.err:not([hidden])', l => l.map(e => e.textContent));
  await page.click('#btn-next');
  if (!(await visibleErr()).length) fail('форма', 'пустой шаг 1 прошёл');
  await page.check('input[value="desserts"]');
  await page.fill('#f-comment', 'тестовый комментарий');
  await page.click('#btn-next');
  await page.fill('#f-date', '2020-01-01'); await page.fill('#f-time', '10:00');
  await page.click('#btn-next');
  if (!(await visibleErr()).some(t => t.includes('раньше'))) fail('форма', 'прошлая дата не отклонена');
  const future = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  await page.fill('#f-date', future);
  await page.click('#btn-next');
  await page.click('#btn-prev'); await page.click('#btn-prev');
  if ((await page.inputValue('#f-comment')) !== 'тестовый комментарий' || !(await page.isChecked('input[value="desserts"]'))) fail('форма', 'шаг 1 сбросился');
  await page.click('#btn-next'); await page.click('#btn-next');
  if ((await page.inputValue('#f-date')) !== future) fail('форма', 'дата сбросилась');
  await page.fill('#f-name', 'Тест'); await page.fill('#f-phone', '12345');
  await page.click('#btn-send');
  if (!(await visibleErr()).some(t => t.includes('10 цифр'))) fail('форма', 'короткий телефон принят');
  if ((await page.inputValue('#f-name')) !== 'Тест') fail('форма', 'имя сбросилось после ошибки');
  // уход со страницы и возврат: черновик на месте
  await page.click('a.back');
  await page.goto(form);
  if ((await page.inputValue('#f-name')) !== 'Тест' || (await page.inputValue('#f-comment')) !== 'тестовый комментарий') fail('форма', 'черновик потерян после перехода');
  await page.fill('#f-phone', '');
  await page.fill('#f-insta', '@test.nick');
  await page.click('#btn-send');
  await page.waitForURL(/prinyato\.html$/, { timeout: 3000 }).catch(() => fail('форма', 'не открылась prinyato.html'));
  const url = page.url();
  if (/[?#]/.test(url)) fail('форма', 'данные в адресе: ' + url);
  if (!(await page.textContent('h1')).includes('Заявка принята (макет)')) fail('форма', 'нет заголовка');
  await page.goto(form);
  if ((await page.inputValue('#f-name')) !== '') fail('форма', 'черновик не очищен после отправки');
  if (errs.length) fail('форма', errs.join(' | '));
  await ctx.close();
  console.log(`  ok (${name})`);
}
await browser.close();
console.log(fails ? `ИТОГО ошибок: ${fails}` : 'ИТОГО: всё прошло');
process.exit(fails ? 1 : 0);
