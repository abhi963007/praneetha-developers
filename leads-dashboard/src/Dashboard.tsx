import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { BarList, CHANNEL_COLOR, FORM_COLOR, Legend, PieChart, TimeChart } from './charts';
import {
  CHANNELS,
  FORM_LABEL,
  PERIODS,
  addDays,
  canGroupBy,
  channelOf,
  countBy,
  dayOf,
  daysBetween,
  fetchAll,
  fetchPage,
  formatDate,
  formatDay,
  formatTime,
  groupByTime,
  pageLabel,
  periodRange,
  rangeLabel,
  today,
  type Grouping,
  type Lead,
  type LeadForm,
  type LoadError,
  type PeriodId,
  type Range,
} from './data';
import { exportExcel, exportPdf, needsPrint, type ReportInfo } from './exports';

const KEY_STORE = 'praneeta-dashboard-key';
const SEEN_STORE = 'praneeta-dashboard-seen';
const REFRESH_MS = 60_000;
const ROWS = 25;

const LEAD_FORMS: LeadForm[] = ['enquiry', 'partner'];

type View = 'leads' | 'newsletter';
type SortKey = 'created_at' | 'name' | 'form' | 'interest' | 'source';

const read = (k: string) => {
  try {
    return localStorage.getItem(k) || '';
  } catch {
    return '';
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    // Storage blocked: the link itself still carries the key.
  }
};

/** The private link is /dashboard#<key>. The part after # is never sent to servers or logs. */
function useDashboardKey() {
  const get = () => decodeURIComponent(window.location.hash.slice(1)) || read(KEY_STORE);
  const [key, setKey] = useState(get);
  useEffect(() => {
    const onHash = () => setKey(get());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return key;
}

const ERRORS: Record<LoadError, { title: string; body: string }> = {
  'bad-link': {
    title: 'Open this page with your private link',
    body: 'The address you used is missing its private part, or it has been changed. Use the full link your team shared with you.',
  },
  'not-configured': {
    title: 'The dashboard is not connected yet',
    body: 'The database settings still need to be added in Vercel. Leads will appear here once that is done.',
  },
  database: {
    title: 'The leads could not be loaded',
    body: 'The database did not answer. Check your connection and try again. If this continues, check whether the Supabase project is paused.',
  },
};

function Tile({ label, value, before, beforeLabel }: { label: string; value: number; before?: number; beforeLabel: string }) {
  const diff = before === undefined ? 0 : value - before;
  return (
    <div className="tile">
      <span>{label}</span>
      <strong>{value.toLocaleString('en-IN')}</strong>
      <small className={diff > 0 ? 'up' : ''}>
        {before === undefined ? beforeLabel : diff === 0 ? `Same as ${beforeLabel}` : `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} than ${beforeLabel}`}
      </small>
    </div>
  );
}

export function Dashboard() {
  const key = useDashboardKey();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<LoadError | null>(null);
  const [updated, setUpdated] = useState('');
  const [stale, setStale] = useState(false);
  const [seen] = useState(() => read(SEEN_STORE));

  const [view, setView] = useState<View>('leads');
  const [period, setPeriod] = useState<PeriodId>('30d');
  const [custom, setCustom] = useState<Range>(() => ({ from: addDays(today(), -6), to: today() }));
  const [form, setForm] = useState<LeadForm | ''>('');
  const [page, setPage] = useState('');
  const [channel, setChannel] = useState('');
  const [search, setSearch] = useState('');
  const [grouping, setGrouping] = useState<Grouping>('day');
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'created_at', asc: false });
  const [tablePage, setTablePage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<'' | 'excel' | 'pdf'>('');
  const [exportFailed, setExportFailed] = useState(false);
  const [printing, setPrinting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const all = await fetchAll(key);
      setLeads(all);
      setUpdated(new Date().toISOString());
      setStale(false);
      if (key) write(KEY_STORE, key);
      write(SEEN_STORE, new Date().toISOString());
    } catch (err) {
      const code = (err as Error).message as LoadError;
      setLeads(null);
      setError(code in ERRORS ? code : 'database');
    }
  }, [key]);

  useEffect(() => {
    void load();
  }, [load]);

  const ready = leads !== null;
  useEffect(() => {
    if (!ready) return;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const latest = await fetchPage(key, 0);
        setLeads((old) => {
          const known = new Set((old || []).map((l) => l.id));
          const fresh = latest.leads.filter((l) => !known.has(l.id));
          return fresh.length ? [...fresh, ...(old || [])] : old;
        });
        setUpdated(new Date().toISOString());
        setStale(false);
      } catch {
        setStale(true);
      }
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [ready, key]);

  const inView = useMemo(
    () => (leads || []).filter((l) => (view === 'newsletter') === (l.form === 'newsletter')),
    [leads, view]
  );
  const firstDay = useMemo(
    () => inView.reduce((min, l) => (dayOf(l.created_at) < min ? dayOf(l.created_at) : min), today()),
    [inView]
  );
  const range = periodRange(period, custom, firstDay);
  const { from, to } = range;

  const between = (a: string, b: string) => inView.filter((l) => dayOf(l.created_at) >= a && dayOf(l.created_at) <= b).length;
  const now = today();

  const inPeriod = useMemo(
    () => inView.filter((l) => dayOf(l.created_at) >= from && dayOf(l.created_at) <= to),
    [inView, from, to]
  );
  const pageOptions = useMemo(() => countBy(inView, (l) => pageLabel(l.source_page)).map((p) => p.label), [inView]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inPeriod.filter(
      (l) =>
        (!form || l.form === form) &&
        (!page || pageLabel(l.source_page) === page) &&
        (!channel || channelOf(l) === channel) &&
        (!q || `${l.name} ${l.email} ${l.phone} ${l.phone.replace(/\D/g, '')} ${l.interest} ${l.message}`.toLowerCase().includes(q))
    );
  }, [inPeriod, form, page, channel, search]);

  const sorted = useMemo(() => {
    const value = (l: Lead) => (sort.key === 'source' ? pageLabel(l.source_page) : sort.key === 'form' ? FORM_LABEL[l.form] : l[sort.key]);
    return [...filtered].sort((a, b) => {
      const order = value(a).localeCompare(value(b), 'en', { sensitivity: 'base' });
      return (sort.asc ? order : -order) || b.created_at.localeCompare(a.created_at);
    });
  }, [filtered, sort]);

  useEffect(() => setTablePage(0), [view, from, to, form, page, channel, search, sort]);

  const group: Grouping = canGroupBy(grouping, range) ? grouping : 'week';
  const buckets = useMemo(() => groupByTime(filtered, { from, to }, group), [filtered, from, to, group]);
  const forms: LeadForm[] = view === 'newsletter' ? ['newsletter'] : form ? [form] : LEAD_FORMS;
  const noun = view === 'newsletter' ? 'sign-ups' : 'leads';

  const channels = countBy(filtered, channelOf);
  const byChannel = CHANNELS.map((label) => ({
    label,
    count: channels.find((c) => c.label === label)?.count || 0,
    color: CHANNEL_COLOR[label],
  }));
  const byForm = LEAD_FORMS.map((f) => ({
    label: FORM_LABEL[f],
    count: filtered.filter((l) => l.form === f).length,
    color: FORM_COLOR[f],
  }));
  const byPage = countBy(filtered, (l) => pageLabel(l.source_page));

  const hasFilters = Boolean(form || page || channel || search);
  const clearFilters = () => {
    setForm('');
    setPage('');
    setChannel('');
    setSearch('');
  };
  const switchView = (v: View) => {
    setView(v);
    setForm('');
    setPage('');
    setOpen(null);
    if (v === 'newsletter' && !['created_at', 'source'].includes(sort.key)) setSort({ key: 'created_at', asc: false });
  };
  const sortBy = (k: SortKey) => setSort((s) => (s.key === k ? { key: k, asc: !s.asc } : { key: k, asc: k !== 'created_at' }));

  const info: ReportInfo = {
    title: view === 'newsletter' ? 'Newsletter sign-ups' : 'Leads',
    period: rangeLabel(range),
    filters: [form && FORM_LABEL[form], page && `From: ${page}`, channel, search && `Search: ${search}`].filter(Boolean).join(', '),
  };

  const runExport = async (kind: 'excel' | 'pdf') => {
    setExportFailed(false);
    if (kind === 'pdf' && needsPrint(sorted)) {
      setPrinting(true);
      return;
    }
    setBusy(kind);
    try {
      await (kind === 'excel' ? exportExcel(sorted, info) : exportPdf(sorted, info));
    } catch (err) {
      console.error(err);
      setExportFailed(true);
    } finally {
      setBusy('');
    }
  };

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done, { once: true });
    const t = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  if (error || !leads) {
    const copy = error && ERRORS[error];
    return (
      <main className="gate">
        <img src="/praneeta-logo.png" alt="Praneeta Developers" width="180" />
        {copy ? (
          <>
            <h1>{copy.title}</h1>
            <p>{copy.body}</p>
            {error === 'database' && (
              <button type="button" className="btn solid" onClick={() => void load()}>
                Try again
              </button>
            )}
          </>
        ) : (
          <p role="status">Loading leads…</p>
        )}
      </main>
    );
  }

  const pageCount = Math.max(1, Math.ceil(sorted.length / ROWS));
  const rows = printing ? sorted : sorted.slice(tablePage * ROWS, (tablePage + 1) * ROWS);
  const headers: { key: SortKey; label: string }[] =
    view === 'newsletter'
      ? [
          { key: 'created_at', label: 'Received' },
          { key: 'source', label: 'Signed up on' },
        ]
      : [
          { key: 'created_at', label: 'Received' },
          { key: 'name', label: 'Name' },
          { key: 'form', label: 'Form' },
          { key: 'interest', label: 'Interested in' },
          { key: 'source', label: 'Came from page' },
        ];
  const columns = view === 'newsletter' ? 4 : 7;

  return (
    <>
      <header className="top">
        <div className="wrap top-row">
          <img src="/praneeta-logo-white-text.png" alt="Praneeta Developers" width="150" />
          <nav className="views" aria-label="View">
            <button type="button" aria-pressed={view === 'leads'} onClick={() => switchView('leads')}>
              Leads
            </button>
            <button type="button" aria-pressed={view === 'newsletter'} onClick={() => switchView('newsletter')}>
              Newsletter
            </button>
          </nav>
          <p className={stale ? 'live stale' : 'live'} role="status">
            {stale ? 'Not updating. Last checked' : 'Updated'} {formatTime(updated)}
          </p>
        </div>
      </header>

      <main className="wrap">
        <h1 className="print-only">
          Praneeta Developers: {info.title}
          <small>
            {info.period}, {sorted.length} entries{info.filters && `, ${info.filters}`}
          </small>
        </h1>

        <section className="tiles" aria-label="Totals">
          <Tile label="Today" value={between(now, now)} before={between(addDays(now, -1), addDays(now, -1))} beforeLabel="yesterday" />
          <Tile label="Last 7 days" value={between(addDays(now, -6), now)} before={between(addDays(now, -13), addDays(now, -7))} beforeLabel="the 7 days before" />
          <Tile label="Last 30 days" value={between(addDays(now, -29), now)} before={between(addDays(now, -59), addDays(now, -30))} beforeLabel="the 30 days before" />
          <Tile label="All time" value={inView.length} beforeLabel={inView.length ? `Since ${formatDay(firstDay)}` : 'Nothing received yet'} />
        </section>

        <section className="filters" aria-label="Filters">
          <div className="seg" role="group" aria-label="Period">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <div className="dates">
              <input type="date" aria-label="From date" value={custom.from} max={now} onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} />
              <span>to</span>
              <input type="date" aria-label="To date" value={custom.to} max={now} onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} />
            </div>
          )}
          {view === 'leads' && (
            <select aria-label="Form" value={form} onChange={(e) => setForm(e.target.value as LeadForm | '')}>
              <option value="">All forms</option>
              {LEAD_FORMS.map((f) => (
                <option key={f} value={f}>
                  {FORM_LABEL[f]}
                </option>
              ))}
            </select>
          )}
          <select aria-label="Page" value={page} onChange={(e) => setPage(e.target.value)}>
            <option value="">All pages</option>
            {pageOptions.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select aria-label="How they found the site" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="">All sources</option>
            {CHANNELS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className="link" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </section>

        <section className="grid-charts">
          <article className="card wide">
            <div className="card-head">
              <div>
                <h2>{view === 'newsletter' ? 'Sign-ups over time' : 'Leads over time'}</h2>
                <p>
                  {filtered.length.toLocaleString('en-IN')} {noun}, {rangeLabel(range)}
                </p>
              </div>
              <div className="seg small" role="group" aria-label="Group by">
                {(['day', 'week', 'month'] as Grouping[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={group === g}
                    disabled={!canGroupBy(g, range)}
                    title={canGroupBy(g, range) ? undefined : 'Choose a shorter period to see single days'}
                    onClick={() => setGrouping(g)}
                  >
                    {g === 'day' ? 'Daily' : g === 'week' ? 'Weekly' : 'Monthly'}
                  </button>
                ))}
              </div>
            </div>
            <Legend forms={forms} />
            <TimeChart buckets={buckets} forms={forms} />
          </article>

          {view === 'leads' && (
            <article className="card">
              <h2>Which form they used</h2>
              <PieChart slices={byForm} unit={daysBetween(from, to) === 1 ? 'leads that day' : 'leads'} />
            </article>
          )}
          <article className="card">
            <h2>How they found the site</h2>
            <PieChart slices={byChannel} unit={noun} />
          </article>
          <article className={view === 'leads' ? 'card' : 'card two'}>
            <h2>Pages that bring {noun}</h2>
            {byPage.length ? <BarList rows={byPage.slice(0, 7)} onPick={setPage} /> : <p className="none">Nothing in this period.</p>}
            {byPage.length > 7 && <p className="more">{byPage.length - 7} more in the page filter</p>}
          </article>
        </section>

        <section className="card list">
          <div className="card-head">
            <div>
              <h2>{view === 'newsletter' ? 'All sign-ups' : 'All leads'}</h2>
              <p>
                {sorted.length.toLocaleString('en-IN')} {hasFilters ? 'match your filters' : 'in this period'}
              </p>
            </div>
            <div className="tools">
              <input type="search" placeholder="Search name, phone, email…" aria-label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
              <button type="button" className="btn" disabled={!sorted.length || Boolean(busy)} onClick={() => void runExport('excel')}>
                {busy === 'excel' ? 'Preparing…' : 'Export Excel'}
              </button>
              <button type="button" className="btn" disabled={!sorted.length || Boolean(busy)} onClick={() => void runExport('pdf')}>
                {busy === 'pdf' ? 'Preparing…' : 'Export PDF'}
              </button>
            </div>
          </div>
          {exportFailed && (
            <p className="warn" role="alert">
              The file could not be created. Check your connection and try again.
            </p>
          )}

          {sorted.length === 0 ? (
            <div className="empty">
              <p>
                {inView.length === 0
                  ? `No ${noun} yet. New ones appear here within a minute of being sent.`
                  : 'Nothing matches this period and these filters.'}
              </p>
              {inView.length > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    clearFilters();
                    setPeriod('all');
                  }}
                >
                  Show everything
                </button>
              )}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  {headers.map((h, i) => (
                    <Fragment key={h.key}>
                      <th aria-sort={sort.key === h.key ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" onClick={() => sortBy(h.key)}>
                          {h.label}
                          <span aria-hidden="true">{sort.key === h.key ? (sort.asc ? '↑' : '↓') : ''}</span>
                        </button>
                      </th>
                      {view === 'newsletter' && i === 0 && <th>Email</th>}
                      {h.key === 'name' && <th>Contact</th>}
                    </Fragment>
                  ))}
                  <th className="no-print">
                    <span className="sr">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => {
                  const isOpen = open === l.id || printing;
                  const isNew = Boolean(seen) && l.created_at > seen;
                  return (
                    <Fragment key={l.id}>
                      <tr className={isOpen ? 'is-open' : ''}>
                        <td data-label="Received">
                          <span className="nowrap">{formatDate(l.created_at)}</span>
                          <small>
                            {formatTime(l.created_at)}
                            {isNew && <mark>New</mark>}
                          </small>
                        </td>
                        {view === 'leads' && (
                          <td data-label="Name" className="name">
                            {l.name}
                          </td>
                        )}
                        <td data-label={view === 'leads' ? 'Contact' : 'Email'}>
                          {l.phone && (
                            <a className="nowrap" href={`tel:${l.phone.replace(/[^\d+]/g, '')}`}>
                              {l.phone}
                            </a>
                          )}
                          <a className="mail" href={`mailto:${l.email}`}>
                            {l.email}
                          </a>
                        </td>
                        {view === 'leads' && (
                          <>
                            <td data-label="Form">
                              <span className="tag nowrap">
                                <i style={{ background: FORM_COLOR[l.form] }} />
                                {FORM_LABEL[l.form]}
                              </span>
                            </td>
                            <td data-label="Interested in">{l.interest}</td>
                          </>
                        )}
                        <td data-label={view === 'leads' ? 'Came from page' : 'Signed up on'}>{pageLabel(l.source_page)}</td>
                        <td className="toggle no-print">
                          <button type="button" className="link" aria-expanded={isOpen} onClick={() => setOpen(open === l.id ? null : l.id)}>
                            {isOpen ? 'Close' : 'Details'}
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="detail">
                          <td colSpan={columns}>
                            {l.message && <p>{l.message}</p>}
                            <dl>
                              <div>
                                <dt>First page they saw</dt>
                                <dd>{pageLabel(l.landing_page)}</dd>
                              </div>
                              <div>
                                <dt>Found the site through</dt>
                                <dd>
                                  {channelOf(l)}
                                  {(l.utm_source || l.referrer) && ` (${l.utm_source || l.referrer.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]})`}
                                </dd>
                              </div>
                              {l.utm_campaign && (
                                <div>
                                  <dt>Campaign</dt>
                                  <dd>{l.utm_campaign}</dd>
                                </div>
                              )}
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}

          {pageCount > 1 && (
            <div className="pager no-print">
              <button type="button" className="btn" disabled={tablePage === 0} onClick={() => setTablePage(tablePage - 1)}>
                Previous
              </button>
              <span>
                Page {tablePage + 1} of {pageCount}
              </span>
              <button type="button" className="btn" disabled={tablePage >= pageCount - 1} onClick={() => setTablePage(tablePage + 1)}>
                Next
              </button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
