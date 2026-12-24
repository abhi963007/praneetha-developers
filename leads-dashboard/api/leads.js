import { rpc } from '../lib/supabase.js';

const PAGE_SIZE = 1000;
const ERRORS = { 401: 'bad-link', 502: 'database', 503: 'not-configured' };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const key = String(req.headers['x-dashboard-key'] || '');
  if (!key) return res.status(401).json({ error: 'bad-link' });

  const offset = Math.max(0, Number.parseInt(req.query.offset, 10) || 0);
  const { status, data } = await rpc('list_leads', { p_key: key, p_offset: offset, p_limit: PAGE_SIZE });
  if (status !== 200) return res.status(status).json({ error: ERRORS[status] });
  return res.status(200).json({ leads: data, more: data.length === PAGE_SIZE });
}
