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

  /** The timed popup: short on purpose, so no message. */
  popup(body) {
    const name = text(body.fullName);
    const phone = text(body.phone, 40);
    const email = text(body.email);
    if (!name || phone.replace(/\D/g, '').length < 7 || !EMAIL_RE.test(email) || body.consent !== true) {
      return { error: 'Name, valid phone, valid email, and consent are required.' };
    }
    return { lead: { ...EMPTY, name, phone, email, interest: text(body.interest) } };
  },

  newsletter(body) {
    const email = text(body.email);
    if (!EMAIL_RE.test(email)) return { error: 'A valid email address is required.' };
    return { lead: { ...EMPTY, email } };
  },
};

/** Supabase over its REST API. The publishable key can only add leads, through add_lead. */
export function storeFromEnv(env = process.env) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return null;
  return {
    /** Resolves to true, or to false when this visitor has sent too many forms. */
    async insert(row, visitor) {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/add_lead`, {
        method: 'POST',
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_lead: row, p_ip: visitor }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const { error } = await res.json();
      if (error && error !== 'limit') throw new Error(`add_lead: ${error}`);
      return !error;
    },
  };
}

const MIN_SECONDS = 3;
const MAX_LINKS = 2;

/** Signs of an automated form: the hidden field was filled, it was sent instantly, or it is full of links. */
function looksAutomated(body, lead) {
  const check = body.check && typeof body.check === 'object' ? body.check : {};
  if (check.trap) return 'hidden field filled';
  if (!(Number(check.seconds) >= MIN_SECONDS)) return 'sent too fast';
  if ((`${lead.name} ${lead.message}`.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS) return 'too many links';
  return '';
}

/** Used only to limit repeats, so the visitor's address itself is not stored. */
function visitorId(req) {
  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim();
  return crypto.createHash('sha256').update(`praneeta-forms:${ip}`).digest('hex').slice(0, 32);
}

/** Saves one form submission. `form` is enquiry, partner, popup or newsletter. */
export async function submitLead(form, rawBody, store, visitor = '') {
  const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
  const { lead, error } = PARSERS[form](body);
  if (error) return { status: 400, json: { ok: false, error } };
  const spam = looksAutomated(body, lead);
  if (spam) {
    console.warn(`Blocked ${form} form: ${spam}`);
    return { status: 422, json: { ok: false, error: 'Your submission could not be accepted. Please call us.' } };
  }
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
    const saved = await store.insert(row, visitor);
    if (!saved) return { status: 429, json: { ok: false, error: 'Too many submissions. Please call us or try later.' } };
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
    const out = await submitLead(form, body, storeFromEnv(), visitorId(req));
    return res.status(out.status).json(out.json);
  };
}
