// Вход по паролю (один пользователь). В окружении хранится только хэш пароля (scrypt).
import crypto from 'node:crypto';
import { query } from './db.js';
import { env } from './config.js';

const SESSION_DAYS = 30;
const COOKIE = 'sid';

/** Делает строку для переменной PASSWORD_HASH: scrypt$<соль>$<хэш>. */
export function makePasswordHash(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 32);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

/** Проверяет, что строка похожа на хэш, сделанный makePasswordHash. */
export function checkPasswordFormat(stored) {
  const p = String(stored || '').split('$');
  return p.length === 3 && p[0] === 'scrypt' && p[1].length > 0 && Buffer.from(p[2], 'base64url').length === 32;
}

/** Сверяет пароль с хэшем. Неверный формат хэша — false. */
export function checkPassword(password, stored) {
  if (!checkPasswordFormat(stored)) return false;
  const [, salt, hash] = String(stored).split('$');
  const got = crypto.scryptSync(String(password), Buffer.from(salt, 'base64url'), 32);
  return crypto.timingSafeEqual(got, Buffer.from(hash, 'base64url'));
}

export function passwordConfigured() {
  return checkPasswordFormat(env.passwordHash);
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return null; }
    }
  }
  return null;
}

export async function createSession(res) {
  const token = crypto.randomBytes(32).toString('base64url');
  await query(`INSERT INTO sessions (token_hash, expires_at) VALUES ($1, now() + make_interval(days => $2))`, [sha(token), SESSION_DAYS]);
  await query('DELETE FROM sessions WHERE expires_at < now()');
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: env.production, maxAge: SESSION_DAYS * 86400_000, path: '/',
  });
}

export async function destroySession(req, res) {
  const token = readCookie(req, COOKIE);
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
  res.clearCookie(COOKIE, { path: '/' });
}

export async function isLoggedIn(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return false;
  const r = await query('SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > now()', [sha(token)]);
  return r.rowCount > 0;
}

// Защита от перебора: не больше 10 неудачных попыток за 15 минут с одного адреса.
const failures = new Map();
const WINDOW_MS = 15 * 60_000;

export function tooManyAttempts(ip) {
  const now = Date.now();
  const list = (failures.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  failures.set(ip, list);
  return list.length >= 10;
}

export function recordFailure(ip) {
  const list = failures.get(ip) || [];
  list.push(Date.now());
  failures.set(ip, list);
}
