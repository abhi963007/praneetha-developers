import { rpc } from '../lib/supabase.js';

/** Daily cron (vercel.json): free Supabase projects are paused after a quiet week. */
export default async function handler(_req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { status } = await rpc('leads_ping', {});
  return res.status(status).json({ ok: status === 200 });
}
