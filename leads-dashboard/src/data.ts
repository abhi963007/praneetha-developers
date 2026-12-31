export type LeadForm = 'enquiry' | 'partner' | 'popup' | 'newsletter';

export interface Lead {
  id: string;
  created_at: string;
  form: LeadForm;
  name: string;
  email: string;
  phone: string;
  interest: string;
  message: string;
  form_page: string;
  source_page: string;
  landing_page: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  deleted_at: string | null;
}

export const FORM_LABEL: Record<LeadForm, string> = {
  enquiry: 'Enquiry',
  partner: 'Channel partner',
  popup: 'Website popup',
  newsletter: 'Newsletter',
};

/* ---------- Dates: every day boundary is India time, whatever device is used ---------- */

const DAY_MS = 86_400_000;
const IST_MS = 5.5 * 3_600_000;

/** A date whose UTC fields read as India wall-clock time. */
export const toIst = (iso: string) => new Date(Date.parse(iso) + IST_MS);
export const dayOf = (iso: string) => toIst(iso).toISOString().slice(0, 10);
export const today = () => new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...opts });
const shortDay = fmt({ day: 'numeric', month: 'short' });
const fullDay = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
const monthName = fmt({ month: 'short', year: 'numeric' });
const timeOnly = fmt({ hour: 'numeric', minute: '2-digit', hour12: true });

export const formatDay = (day: string) => fullDay.format(new Date(day));
export const formatDate = (iso: string) => fullDay.format(toIst(iso));
export const formatTime = (iso: string) => timeOnly.format(toIst(iso));

/* ---------- Periods ---------- */

export type PeriodId = 'today' | 'yesterday' | '7d' | '30d' | 'month' | 'all' | 'custom';

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' },
];

export interface Range {
  from: string;
  to: string;
}

export function periodRange(id: PeriodId, custom: Range, firstDay: string): Range {
  const now = today();
  switch (id) {
    case 'today':
      return { from: now, to: now };
    case 'yesterday':
      return { from: addDays(now, -1), to: addDays(now, -1) };
    case '7d':
      return { from: addDays(now, -6), to: now };
    case '30d':
      return { from: addDays(now, -29), to: now };
    case 'month':
      return { from: `${now.slice(0, 7)}-01`, to: now };
    case 'all':
      return { from: firstDay, to: now };
    case 'custom':
      return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
  }
}

export const rangeLabel = ({ from, to }: Range) =>
  from === to
    ? formatDay(from)
    : `${from.slice(0, 4) === to.slice(0, 4) ? shortDay.format(new Date(from)) : formatDay(from)} to ${formatDay(to)}`;

/* ---------- Grouping over time ---------- */

export type Grouping = 'day' | 'week' | 'month';

export interface Bucket {
  key: string;
  label: string;
  title: string;
  counts: Partial<Record<LeadForm, number>>;
  total: number;
}

const MAX_DAY_BUCKETS = 62;
export const canGroupBy = (g: Grouping, r: Range) => g !== 'day' || daysBetween(r.from, r.to) <= MAX_DAY_BUCKETS;

function bucketStart(day: string, g: Grouping) {
  if (g === 'day') return day;
  if (g === 'month') return `${day.slice(0, 7)}-01`;
  const weekday = (new Date(day).getUTCDay() + 6) % 7; // Monday = 0
  return addDays(day, -weekday);
}

export function groupByTime(leads: Lead[], range: Range, g: Grouping): Bucket[] {
  const buckets = new Map<string, Bucket>();
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    const key = bucketStart(day, g);
    if (buckets.has(key)) continue;
    const date = new Date(key);
    const label = g === 'month' ? monthName.format(date) : shortDay.format(date);
    const title =
      g === 'day' ? formatDay(key) : g === 'week' ? `${shortDay.format(date)} to ${formatDay(addDays(key, 6))}` : label;
    buckets.set(key, { key, label, title, counts: {}, total: 0 });
  }
  for (const lead of leads) {
    const b = buckets.get(bucketStart(dayOf(lead.created_at), g));
    if (!b) continue;
    b.counts[lead.form] = (b.counts[lead.form] || 0) + 1;
    b.total += 1;
  }
  return [...buckets.values()];
}

/* ---------- Where a lead came from ---------- */

const PAGE_LABELS: Record<string, string> = {
  '/': 'Home',
  '/home': 'Home',
  '/about': 'About us',
  '/about-us': 'About us',
  '/properties': 'Projects',
  '/gallery': 'Gallery',
  '/become-a-partner': 'Become a partner',
  '/partner': 'Become a partner',
  '/channel-partner': 'Become a partner',
  '/blogs': 'Blogs',
  '/insights': 'Blogs',
  '/contact': 'Contact',
  '/contact-us': 'Contact',
  '/disclaimer': 'Disclaimer',
  '/privacy-policy': 'Privacy policy',
  '/property/lakshmi-homes-kardanur': 'Lakshmi Homes',
  '/property/lakshmi-nivas-kardanur': 'Lakshmi Homes',
  '/property/amity-villas-mokila': 'Amity Villas',
  '/property/the-patio-mokila': 'The Patio',
  '/property/santorini-villas-mokila': 'Santorini Villas',
  '/property/meridian-kondakal': 'Meridian',
  '/property/singapur-town-phase-1': 'Singapur Town Phase 1',
  '/property/singapur-town-phase-2': 'Singapur Town Phase 2',
  '/property/villa-project-kondakal-sheriguda': 'Affordable Villas, Kondakal',
};

const words = (slug: string) => slug.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function pageLabel(path: string): string {
  if (!path) return 'Unknown';
  if (PAGE_LABELS[path]) return PAGE_LABELS[path];
  const [, section, slug = ''] = path.split('/');
  if (section === 'property') return words(slug);
  if (section === 'category') return `${words(slug)} projects`;
  if (section === 'blogs' || section === 'insights') return `Blog: ${words(slug)}`;
  return path;
}

export const CHANNELS = ['Direct', 'Search engine', 'Social media', 'Other website'] as const;
export type Channel = (typeof CHANNELS)[number];

export function channelOf(lead: Lead): Channel {
  let host = '';
  try {
    host = lead.referrer ? new URL(lead.referrer).hostname : '';
  } catch {
    host = '';
  }
  const from = `${lead.utm_source} ${host}`.toLowerCase();
  if (/facebook|instagram|whatsapp|wa\.me|youtube|linkedin|twitter|\bt\.co\b|\bx\.com\b|\b(fb|ig)\b/.test(from)) {
    return 'Social media';
  }
  if (/google|bing|yahoo|duckduckgo|ecosia/.test(from)) return 'Search engine';
  return from.trim() ? 'Other website' : 'Direct';
}

export function countBy<T extends string>(leads: Lead[], pick: (l: Lead) => T): { label: T; count: number }[] {
  const counts = new Map<T, number>();
  for (const l of leads) counts.set(pick(l), (counts.get(pick(l)) || 0) + 1);
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

/* ---------- Loading ---------- */

export type LoadError = 'signed-out' | 'not-configured' | 'database';

export async function fetchPage(offset: number): Promise<{ leads: Lead[]; more: boolean }> {
  let res: Response;
  try {
    res = await fetch(`/api/leads?offset=${offset}`);
  } catch {
    throw new Error('database');
  }
  const json = await res.json().catch(() => ({ error: 'database' }));
  if (!res.ok) throw new Error(json.error || 'database');
  // One timestamp format, so times can be compared as text.
  const leads = (json.leads as Lead[]).map((l) => ({ ...l, created_at: new Date(l.created_at).toISOString() }));
  return { leads, more: json.more };
}

export async function fetchAll(): Promise<Lead[]> {
  const byId = new Map<string, Lead>();
  for (let offset = 0, more = true; more; ) {
    const page = await fetchPage(offset);
    page.leads.forEach((l) => byId.set(l.id, l));
    offset += page.leads.length;
    more = page.more;
  }
  return [...byId.values()];
}

/* ---------- Changing ---------- */

async function change(method: 'PATCH' | 'DELETE', body: object) {
  const res = await fetch('/api/leads', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (res?.ok) return;
  throw new Error(res?.status === 401 ? 'signed-out' : 'failed');
}

export const setTrashed = (ids: string[], deleted: boolean) => change('PATCH', { ids, deleted });
export const eraseLeads = (ids: string[]) => change('DELETE', { ids });
