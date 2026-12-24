import { readBody, sessionToken } from '../lib/session.js';
import { rpc } from '../lib/supabase.js';

const PAGE_SIZE = 1000;
const ERRORS = { 401: 'signed-out', 502: 'database', 503: 'not-configured' };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** GET lists leads. PATCH moves to the trash or restores. DELETE removes trashed leads for good. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const token = sessionToken(req);
  if (!token) return res.status(401).json({ error: 'signed-out' });
  const fail = (status) => res.status(status).json({ error: ERRORS[status] });

  if (req.method === 'GET') {
    const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
    const { status, data } = await rpc('dashboard_leads', { p_token: token, p_offset: offset, p_limit: PAGE_SIZE });
    if (status !== 200) return fail(status);
    return res.status(200).json({ leads: data, more: data.length === PAGE_SIZE });
  }

  if (req.method === 'PATCH' || req.method === 'DELETE') {
    const { ids, deleted } = readBody(req);
    const valid = Array.isArray(ids) && ids.length > 0 && ids.length <= 5000 && ids.every((id) => UUID.test(id));
    if (!valid || (req.method === 'PATCH' && typeof deleted !== 'boolean')) {
      return res.status(400).json({ error: 'invalid' });
    }
    const { status, data } =
      req.method === 'PATCH'
        ? await rpc('dashboard_trash', { p_token: token, p_ids: ids, p_deleted: deleted })
        : await rpc('dashboard_erase', { p_token: token, p_ids: ids });
    if (status !== 200) return fail(status);
    return res.status(200).json({ ok: true, count: data });
  }

  res.setHeader('Allow', 'GET, PATCH, DELETE');
  return res.status(405).json({ error: 'Method not allowed.' });
}
