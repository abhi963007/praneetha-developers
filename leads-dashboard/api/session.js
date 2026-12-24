import { answer, endSession, readBody, sessionToken, visitorId } from '../lib/session.js';
import { rpc } from '../lib/supabase.js';

/** POST signs in with the passcode, DELETE signs out. */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'POST') {
    const passcode = String(readBody(req).passcode || '');
    return answer(res, await rpc('dashboard_login', { p_passcode: passcode, p_ip: visitorId(req) }));
  }
  if (req.method === 'DELETE') {
    const token = sessionToken(req);
    if (token) await rpc('dashboard_logout', { p_token: token });
    endSession(res);
    return res.status(200).json({ ok: true });
  }
  res.setHeader('Allow', 'POST, DELETE');
  return res.status(405).json({ error: 'Method not allowed.' });
}
