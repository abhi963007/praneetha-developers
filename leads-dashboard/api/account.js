import { sessionToken } from '../lib/session.js';
import { rpc } from '../lib/supabase.js';

/** GET shows passcode age and signed-in devices. DELETE signs out every other device. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const token = sessionToken(req);
  if (!token) return res.status(401).json({ error: 'signed-out' });
  const name = { GET: 'dashboard_account', DELETE: 'dashboard_sign_out_others' }[req.method];
  if (!name) {
    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const { status, data } = await rpc(name, { p_token: token });
  if (status !== 200) return res.status(status).json({ error: status === 401 ? 'signed-out' : 'database' });
  return res.status(200).json(req.method === 'GET' ? data : { ok: true });
}
