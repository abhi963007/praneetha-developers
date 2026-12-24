import { answer, readBody, visitorId } from '../lib/session.js';
import { rpc } from '../lib/supabase.js';

/** Sets a new passcode. `current` is the present passcode or the one-time setup key. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const { current, next } = readBody(req);
  const args = { p_current: String(current || ''), p_new: String(next || ''), p_ip: visitorId(req) };
  return answer(res, await rpc('dashboard_set_passcode', args));
}
