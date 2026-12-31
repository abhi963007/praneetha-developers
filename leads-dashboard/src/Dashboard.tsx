import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LeadList } from './LeadList';
import { LEAD_FORMS, Overview } from './Overview';
import { Settings } from './Settings';
import { signOut } from './auth';
import { eraseLeads, fetchAll, fetchPage, formatTime, setTrashed, type Lead } from './data';
import { startFilters, type FilterValues } from './filters';

const SEEN_STORE = 'praneeta-dashboard-seen';
const REFRESH_MS = 60_000;

type View = 'overview' | 'leads' | 'newsletter' | 'trash' | 'settings';

const icon = (d: string) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const VIEWS: { id: View; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: icon('M4 20V10M10 20V4M16 20v-7M22 20H2') },
  { id: 'leads', label: 'All leads', icon: icon('M16 20v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V20M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M22 20v-1.5a4 4 0 0 0-3-3.85M15.5 4.2a3.5 3.5 0 0 1 0 6.7') },
  { id: 'newsletter', label: 'Newsletter', icon: icon('M3 6h18v12H3zM3 7l9 6.5L21 7') },
  { id: 'trash', label: 'Trash', icon: icon('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5') },
  { id: 'settings', label: 'Settings', icon: icon('M4 7h9M19 7h1M4 17h1M11 17h9M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5') },
];
const LOG_OUT = icon('M10 4H5v16h5M15 8l4 4-4 4M19 12H9');

const viewFromUrl = (): View => {
  const v = new URLSearchParams(window.location.search).get('view');
  return VIEWS.find((x) => x.id === v)?.id || 'overview';
};
const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_STORE) || '';
  } catch {
    return '';
  }
};
const saveSeen = () => {
  try {
    localStorage.setItem(SEEN_STORE, new Date().toISOString());
  } catch {
    // Storage blocked: only the "New" labels are lost.
  }
};

interface Notice {
  text: string;
  undo?: () => void;
}

export function Dashboard({ onSignedOut }: { onSignedOut: () => void }) {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<'' | 'database' | 'not-configured'>('');
  const [updated, setUpdated] = useState('');
  const [stale, setStale] = useState(false);
  const [seen] = useState(readSeen);
  const [view, setView] = useState<View>(viewFromUrl);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [overview, setOverview] = useState<FilterValues>(() => startFilters('30d'));
  const [list, setList] = useState<FilterValues>(() => startFilters('all'));
  const [news, setNews] = useState<FilterValues>(() => startFilters('all'));
  const [trash, setTrash] = useState<FilterValues>(() => startFilters('all'));
  const changes = useRef(0);

  const go = (next: View) => {
    setMenu(false);
    if (next === view) return;
    window.history.pushState(null, '', next === 'overview' ? '/' : `/?view=${next}`);
    setView(next);
  };
  useEffect(() => {
    const back = () => setView(viewFromUrl());
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      setLeads(await fetchAll());
      setUpdated(new Date().toISOString());
      setStale(false);
      saveSeen();
    } catch (err) {
      const code = (err as Error).message;
      if (code === 'signed-out') return onSignedOut();
      setError(code === 'not-configured' ? code : 'database');
    }
  }, [onSignedOut]);
  useEffect(() => {
    void load();
  }, [load]);

  const ready = leads !== null;
  useEffect(() => {
    if (!ready) return;
    const refresh = async () => {
      if (document.hidden) return;
      const before = changes.current;
      try {
        const latest = await fetchPage(0);
        if (changes.current !== before) return; // Something was deleted meanwhile; this answer is out of date.
        setLeads((old) => {
          if (!latest.more || !old) return latest.leads;
          const fresh = new Set(latest.leads.map((l) => l.id));
          return [...latest.leads, ...old.filter((l) => !fresh.has(l.id))];
        });
        setUpdated(new Date().toISOString());
        setStale(false);
      } catch (err) {
        if ((err as Error).message === 'signed-out') onSignedOut();
        else setStale(true);
      }
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [ready, onSignedOut]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), notice.undo ? 10_000 : 5_000);
    return () => window.clearTimeout(t);
  }, [notice]);

  /** Shows the change at once, and reloads the real state if saving fails. */
  const change = async (update: (all: Lead[]) => Lead[], save: () => Promise<void>, done: Notice) => {
    changes.current += 1;
    setLeads((all) => all && update(all));
    setNotice(done);
    try {
      await save();
    } catch (err) {
      if ((err as Error).message === 'signed-out') return onSignedOut();
      setNotice({ text: 'That did not work. Check your connection and try again.' });
      fetchAll().then(setLeads, () => setStale(true));
    }
  };
  const mark = (ids: string[], deleted: boolean, done: Notice) => {
    const set = new Set(ids);
    const at = deleted ? new Date().toISOString() : null;
    void change(
      (all) => all.map((l) => (set.has(l.id) ? { ...l, deleted_at: at } : l)),
      () => setTrashed(ids, deleted),
      done
    );
  };
  const count = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
  const actions = {
    onTrash: (ids: string[]) =>
      mark(ids, true, { text: `${count(ids.length)} moved to the trash.`, undo: () => mark(ids, false, { text: `${count(ids.length)} restored.` }) }),
    onRestore: (ids: string[]) => mark(ids, false, { text: `${count(ids.length)} restored.` }),
    onErase: (ids: string[]) => {
      const set = new Set(ids);
      void change((all) => all.filter((l) => !set.has(l.id)), () => eraseLeads(ids), { text: `${count(ids.length)} deleted forever.` });
    },
  };

  const { active, signUps, trashed } = useMemo(() => {
    const kept = (leads || []).filter((l) => !l.deleted_at);
    return {
      active: kept.filter((l) => l.form !== 'newsletter'),
      signUps: kept.filter((l) => l.form === 'newsletter'),
      trashed: (leads || []).filter((l) => l.deleted_at),
    };
  }, [leads]);
  const fresh = seen ? active.filter((l) => l.created_at > seen).length : 0;
  const logOut = () => void signOut().finally(onSignedOut);

  if (error || !leads) {
    return (
      <main className="gate">
        <img src="/praneeta-logo.png" alt="Praneeta Developers" width="180" />
        {error ? (
          <>
            <h1>{error === 'database' ? 'The leads could not be loaded' : 'The dashboard is not connected yet'}</h1>
            <p>
              {error === 'database'
                ? 'The database did not answer. Check your connection and try again. If this continues, check whether the Supabase project is paused.'
                : 'The database settings still need to be added in Vercel.'}
            </p>
            <button type="button" className="btn solid" onClick={() => void load()}>
              Try again
            </button>
          </>
        ) : (
          <p role="status">Loading leads…</p>
        )}
      </main>
    );
  }

  const title = VIEWS.find((v) => v.id === view)!.label;
  const badge: Partial<Record<View, string>> = {
    leads: fresh ? `${fresh} new` : '',
    trash: trashed.length ? String(trashed.length) : '',
  };

  return (
    <div className="app">
      <aside className={menu ? 'side is-open' : 'side'}>
        <img src="/praneeta-logo-white-text.png" alt="Praneeta Developers" width="150" />
        <nav aria-label="Main">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-current={view === v.id ? 'page' : undefined} onClick={() => go(v.id)}>
              {v.icon}
              <span>{v.label}</span>
              {badge[v.id] && <em className={v.id === 'leads' ? 'is-new' : ''}>{badge[v.id]}</em>}
            </button>
          ))}
        </nav>
        <button type="button" className="log-out" onClick={logOut}>
          {LOG_OUT}
          <span>Log out</span>
        </button>
      </aside>
      {menu && <div className="veil" onClick={() => setMenu(false)} />}

      <main className={`main view-${view}`}>
        <header className="head">
          <button type="button" className="menu-button" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {icon('M4 7h16M4 12h16M4 17h16')}
          </button>
          <h1>{title}</h1>
          <p className={stale ? 'live stale' : 'live'} role="status">
            {stale ? 'Not updating. Last checked' : 'Updated'} {formatTime(updated)}
          </p>
        </header>

        {view === 'overview' && (
          <Overview
            leads={active}
            signUps={signUps.length}
            filters={overview}
            onFilters={setOverview}
            onShowAll={() => go('leads')}
            onShowPage={(page) => {
              setList({ ...overview, page, search: '' });
              go('leads');
            }}
          />
        )}
        {view === 'leads' && <LeadList key="leads" kind="leads" leads={active} forms={LEAD_FORMS} seen={seen} filters={list} onFilters={setList} {...actions} />}
        {view === 'newsletter' && (
          <LeadList key="newsletter" kind="newsletter" leads={signUps} forms={['newsletter']} seen={seen} filters={news} onFilters={setNews} {...actions} />
        )}
        {view === 'trash' && (
          <LeadList key="trash" kind="trash" leads={trashed} forms={['enquiry', 'partner', 'popup', 'newsletter']} seen="" filters={trash} onFilters={setTrash} {...actions} />
        )}
        {view === 'settings' && <Settings onNotice={(text) => setNotice({ text })} onSignOut={logOut} />}
      </main>

      <div className="notice-area" role="status">
        {notice && (
          <div className="notice">
            {notice.text}
            {notice.undo && (
              <button type="button" onClick={notice.undo}>
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
