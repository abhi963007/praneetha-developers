import { sessionToken } from '../lib/session.js';
import { rpc } from '../lib/supabase.js';

const PAGE_SIZE = 1000;
const ERRORS = { 401: 'signed-out', 502: 'database', 503: 'not-configured' };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const token = sessionToken(req);
  if (!token) return res.status(401).json({ error: 'signed-out' });

  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  const { status, data } = await rpc('dashboard_leads', { p_token: token, p_offset: offset, p_limit: PAGE_SIZE });
  if (status !== 200) return res.status(status).json({ error: ERRORS[status] });
  return res.status(200).json({ leads: data, more: data.length === PAGE_SIZE });
}
