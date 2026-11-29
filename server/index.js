// Точка входа: Express, вход, страницы и API.
import express from 'express';
import path from 'node:path';
import { env, ROOT, NICHES, CITIES, AMOUNTS, SOURCES } from './config.js';
import { migrate, query } from './db.js';
import { HttpError } from './errors.js';
import {
  checkPassword, createSession, destroySession, isLoggedIn, makePasswordHash, passwordConfigured,
  recordFailure, tooManyAttempts,
} from './auth.js';
import { getFilters, getTheme, saveFilters, saveTheme } from './settings.js';
import { failInterruptedJobs, getJob, latestJob, retryJob, startSearch } from './jobs.js';
import { getCard, listPlaces, setContactMark, setStatus } from './places.js';
import { createTask, deleteTask, getTask, listTasks, updateTask } from './mockups.js';
import { renderLogin, renderPage } from './pages.js';
import { purgeOld } from './cache.js';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Frame-Options', 'DENY');
  next();
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const idParam = (req) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(400, 'Неверный номер');
  return id;
};

// Здоровье сервиса для Render. Отвечает и тогда, когда база недоступна (db: false).
app.get('/api/health', wrap(async (req, res) => {
  let db = false;
  try { await query('SELECT 1'); db = true; } catch { /* db=false в ответе и есть сигнал */ }
  res.json({ ok: true, db });
}));

app.use(express.static(path.join(ROOT, 'public'), { index: false, maxAge: '1h' }));

// Вход
app.get('/login', wrap(async (req, res) => {
  if (passwordConfigured() && (await isLoggedIn(req))) return res.redirect('/');
  res.type('html').send(renderLogin('light', { configured: passwordConfigured() }));
}));

app.post('/login', wrap(async (req, res) => {
  const wantsJson = req.is('application/json');
  const fail = (status, message) => (wantsJson ? res.status(status).json({ error: message }) : res.redirect('/login'));
  if (!passwordConfigured()) return fail(503, 'Пароль не задан: нет переменной PASSWORD_HASH в Render');
  if (tooManyAttempts(req.ip)) return fail(429, 'Слишком много неверных попыток. Подожди 15 минут.');
  if (!checkPassword(req.body?.password || '', env.passwordHash)) {
    recordFailure(req.ip);
    return fail(401, 'Неверный пароль');
  }
  await createSession(res);
  return wantsJson ? res.json({ ok: true }) : res.redirect('/');
}));

// Хэш пароля можно сделать, только пока PASSWORD_HASH не задан: сервер ничего не сохраняет, только показывает строку.
app.post('/api/make-hash', (req, res) => {
  if (passwordConfigured()) return res.status(403).json({ error: 'Пароль уже задан. Новый хэш делается командой npm run hash-password' });
  const pw = String(req.body?.password || '');
  if (pw.length < 8) return res.status(400).json({ error: 'Пароль должен быть не короче 8 символов' });
  res.json({ hash: makePasswordHash(pw) });
});

app.post('/logout', wrap(async (req, res) => {
  await destroySession(req, res);
  res.redirect('/login');
}));

// Всё ниже — только после входа.
app.use(wrap(async (req, res, next) => {
  if (passwordConfigured() && (await isLoggedIn(req))) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Нужно войти заново' });
  res.redirect('/login');
}));

// Страницы
const PAGES = { '/': 'list', '/filters': 'filters', '/makety': 'makety', '/settings': 'settings' };
for (const [route, page] of Object.entries(PAGES)) {
  app.get(route, wrap(async (req, res) => res.type('html').send(renderPage(page, await getTheme()))));
}
for (const old of ['/niches', '/cities', '/amount', '/sources']) app.get(old, (req, res) => res.redirect(301, '/filters'));

// API: справочники и настройки
app.get('/api/config', (req, res) => res.json({
  niches: NICHES.map(({ id, name }) => ({ id, name })), cities: CITIES.map(({ id, name }) => ({ id, name })), amounts: AMOUNTS, sources: SOURCES,
}));
app.get('/api/filters', wrap(async (req, res) => res.json(await getFilters())));
app.put('/api/filters', wrap(async (req, res) => res.json(await saveFilters(req.body || {}))));
app.put('/api/settings/theme', wrap(async (req, res) => res.json(await saveTheme(req.body?.theme))));

// API: поиск
app.post('/api/search', wrap(async (req, res) => res.json(await startSearch(await getFilters()))));
app.get('/api/jobs/latest', wrap(async (req, res) => res.json({ job: await latestJob() })));
app.get('/api/jobs/:id', wrap(async (req, res) => res.json({ job: await getJob(idParam(req)) })));
app.post('/api/jobs/:id/retry', wrap(async (req, res) => res.json(await retryJob(idParam(req)))));

// API: список и карточки
app.get('/api/places', wrap(async (req, res) => res.json(await listPlaces({
  category: req.query.category || null, showSkipped: req.query.skipped === '1',
}))));
app.get('/api/places/:id', wrap(async (req, res) => res.json(await getCard(idParam(req)))));
app.put('/api/places/:id/status', wrap(async (req, res) => res.json(await setStatus(idParam(req), req.body?.status))));
app.put('/api/places/:id/contacts/:channel', wrap(async (req, res) => res.json(await setContactMark(idParam(req), req.params.channel, req.body || {}))));
app.post('/api/places/:id/mockup', wrap(async (req, res) => res.json(await createTask(idParam(req)))));

// API: макеты
app.get('/api/mockups', wrap(async (req, res) => res.json({ items: await listTasks(req.query.status || null) })));
app.get('/api/mockups/:id', wrap(async (req, res) => res.json(await getTask(idParam(req)))));
app.put('/api/mockups/:id', wrap(async (req, res) => res.json(await updateTask(idParam(req), req.body || {}))));
app.delete('/api/mockups/:id', wrap(async (req, res) => res.json(await deleteTask(idParam(req)))));

app.use('/api', (req, res) => res.status(404).json({ error: 'Нет такого адреса API' }));
app.use((req, res) => res.status(404).type('text').send('Страница не найдена'));

// Ошибки: понятный текст на странице, подробности — в логе.
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err instanceof HttpError ? err.status : (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error(req.method, req.path, err);
  const message = status >= 500
    ? (/ECONNREFUSED|ENOTFOUND|timeout|terminat/i.test(err.message) ? 'Нет связи с базой данных. Попробуй ещё раз через минуту.' : `Ошибка сервера: ${err.message}`)
    : err.message;
  if (req.path.startsWith('/api/')) return res.status(status).json({ error: message });
  res.status(status).type('text').send(message);
});

async function main() {
  await migrate();
  await failInterruptedJobs();
  await purgeOld();
  if (!passwordConfigured()) console.warn('PASSWORD_HASH не задан или записан неверно: вход закрыт, /login покажет, как сделать хэш.');
  app.listen(env.port, () => console.log(`Сервер слушает порт ${env.port}`));
}

main().catch((e) => {
  console.error('Сервер не запустился:', e.message);
  process.exit(1);
});
