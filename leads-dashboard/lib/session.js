import crypto from 'node:crypto';

const COOKIE = '__Host-leads';
const HOURS = 12;

/** Page scripts cannot read this cookie, and other websites cannot make the browser send it. */
const cookie = (value, maxAge) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

export const startSession = (res, token) => res.setHeader('Set-Cookie', cookie(token, HOURS * 3600));
export const endSession = (res) => res.setHeader('Set-Cookie', cookie('', 0));

export function sessionToken(req) {
  const found = String(req.headers.cookie || '')
    .split(/;\s*/)
    .find((c) => c.startsWith(`${COOKIE}=`));
  return found ? found.slice(COOKIE.length + 1) : '';
}

/** Used only to slow down guessing, so the address itself is not stored. */
export function visitorId(req) {
  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim();
  return crypto.createHash('sha256').update(`praneeta-leads:${ip}`).digest('hex').slice(0, 32);
}

const STATUS = { wrong: 401, locked: 429, weak: 400, 'not-set': 409 };

/** Answers a login or passcode change: a session cookie, or the reason it failed. */
export function answer(res, { status, data }) {
  if (status !== 200) return res.status(status).json({ error: status === 503 ? 'not-configured' : 'database' });
  if (data.error) return res.status(STATUS[data.error] || 400).json({ error: data.error });
  startSession(res, data.token);
  return res.status(200).json({ ok: true });
}

export function readBody(req) {
  try {
    return req.body && typeof req.body === 'object' ? req.body : {};
  } catch {
    return {};
  }
}
