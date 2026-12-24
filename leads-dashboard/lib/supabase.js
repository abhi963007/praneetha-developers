/** Calls a database function. The publishable key alone cannot read leads: dashboard_leads checks the session. */
export async function rpc(name, args) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return { status: 503 };
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return { status: 200, data: await res.json().catch(() => null) };
    const problem = await res.json().catch(() => ({}));
    if (problem.code === '28000') return { status: 401 };
    console.error(`Supabase ${name} ${res.status}:`, problem.message);
  } catch (err) {
    console.error(`Supabase ${name}:`, err.message);
  }
  return { status: 502 };
}
