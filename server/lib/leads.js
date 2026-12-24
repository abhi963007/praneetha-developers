import crypto from 'node:crypto';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const text = (value, max = 200) => String(value ?? '').trim().slice(0, max);

/** Where the visitor came from. Sent by the site, optional, never blocks a lead. */
function readSource(body) {
  const s = body.source && typeof body.source === 'object' ? body.source : {};
  return {
    form_page: text(s.formPage, 300),
    source_page: text(s.sourcePage, 300),
    landing_page: text(s.landingPage, 300),
    referrer: text(s.referrer, 300),
    utm_source: text(s.utmSource, 100),
    utm_medium: text(s.utmMedium, 100),
    utm_campaign: text(s.utmCampaign, 150),
  };
}

const EMPTY = { name: '', phone: '', interest: '', message: '' };

const PARSERS = {
  enquiry(body) {
    const firstName = text(body.firstName, 100);
    const lastName = text(body.lastName, 100);
    const email = text(body.email);
    const phone = text(body.phone, 40);
    const interest = text(body.interest);
    const message = text(body.message, 4000);
    if (!firstName || !lastName || !EMAIL_RE.test(email) || !phone || !interest || !message || body.consent !== true) {
      return { error: 'All contact fields, valid email, and consent are required.' };
    }
    return { lead: { name: `${firstName} ${lastName}`, email, phone, interest, message } };
  },

  partner(body) {
    const name = text(body.fullName);
    const phone = text(body.phone, 40);
    const email = text(body.email);
    const interest = text(body.opportunity || body.partnerType);
    const message = text(body.projectDetails || body.preferredProject || body.notes, 4000);
    if (
      !name ||
      phone.replace(/\D/g, '').length < 7 ||
      !EMAIL_RE.test(email) ||
      !interest ||
      !message ||
      body.consent !== true
    ) {
      return {
        error:
          'Full name, valid phone, valid email, collaboration opportunity, land/project details, and consent are required.',
      };
    }
    return { lead: { name, email, phone, interest, message } };
  },

  newsletter(body) {
    const email = text(body.email);
    if (!EMAIL_RE.test(email)) return { error: 'A valid email address is required.' };
    return { lead: { ...EMPTY, email } };
  },
};

/** Supabase over its REST API. The publishable key may add a lead but cannot read any. */
export function storeFromEnv(env = process.env) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return null;
  return {
    async insert(row) {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
        method: 'POST',
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
    },
  };
}

/** Saves one form submission. `form` is enquiry, partner or newsletter. */
export async function submitLead(form, rawBody, store) {
  const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
  const { lead, error } = PARSERS[form](body);
  if (error) return { status: 400, json: { ok: false, error } };
  if (!store) {
    console.error('Lead NOT saved: SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY are not set.');
    return { status: 503, json: { ok: false, error: 'Submissions are not available right now.' } };
  }

  const row = {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    form,
    ...lead,
    ...readSource(body),
  };
  try {
    await store.insert(row);
  } catch (err) {
    console.error('Lead NOT saved:', err.message);
    return { status: 502, json: { ok: false, error: 'Could not save your submission. Please try again.' } };
  }
  return { status: 201, json: { ok: true, id: row.id, createdAt: row.created_at } };
}

/** Wraps a form as a Vercel function. */
export function formHandler(form) {
  return async (req, res) => {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed.' });
    }
    let body;
    try {
      body = req.body;
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid request.' });
    }
    const out = await submitLead(form, body, storeFromEnv());
    return res.status(out.status).json(out.json);
  };
}
