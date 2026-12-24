import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { FORM_COLOR } from './charts';
import { FORM_LABEL, channelOf, formatDate, formatTime, pageLabel, type Lead, type LeadForm } from './data';
import { exportExcel, exportPdf, needsPrint, type ReportInfo } from './exports';
import { FilterBar, useFiltered, type FilterValues } from './filters';

const ROWS = 50;
type SortKey = 'created_at' | 'name' | 'form' | 'interest' | 'source';

interface Props {
  kind: 'leads' | 'newsletter' | 'trash';
  leads: Lead[];
  forms: LeadForm[];
  seen: string;
  filters: FilterValues;
  onFilters: (f: FilterValues) => void;
  onTrash: (ids: string[]) => void;
  onRestore: (ids: string[]) => void;
  onErase: (ids: string[]) => void;
}

const COPY = {
  leads: { title: 'All leads', one: 'lead', many: 'leads', empty: 'No leads yet. New ones appear here within a minute of being sent.' },
  newsletter: { title: 'Newsletter sign-ups', one: 'sign-up', many: 'sign-ups', empty: 'No sign-ups yet.' },
  trash: { title: 'Trash', one: 'entry', many: 'entries', empty: 'The trash is empty.' },
};

export function LeadList({ kind, leads, forms, seen, filters, onFilters, onTrash, onRestore, onErase }: Props) {
  const copy = COPY[kind];
  const full = kind !== 'newsletter';
  const { shown, pages, periodLabel, describe, active } = useFiltered(leads, filters);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'created_at', asc: false });
  const [pageNo, setPageNo] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<'' | 'excel' | 'pdf'>('');
  const [exportFailed, setExportFailed] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [erasing, setErasing] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const sorted = useMemo(() => {
    const value = (l: Lead) => (sort.key === 'source' ? pageLabel(l.source_page) : sort.key === 'form' ? FORM_LABEL[l.form] : l[sort.key]);
    return [...shown].sort((a, b) => {
      const order = value(a).localeCompare(value(b), 'en', { sensitivity: 'base' });
      return (sort.asc ? order : -order) || b.created_at.localeCompare(a.created_at);
    });
  }, [shown, sort]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / ROWS));
  const current = Math.min(pageNo, pageCount - 1);
  const rows = printing ? sorted : sorted.slice(current * ROWS, (current + 1) * ROWS);

  useEffect(() => {
    setPageNo(0);
    setPicked(new Set());
  }, [filters, sort]);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [current, filters, sort]);

  // Only rows that are still listed count as picked.
  const chosen = sorted.filter((l) => picked.has(l.id)).map((l) => l.id);
  const allOnPage = rows.length > 0 && rows.every((l) => picked.has(l.id));
  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(picked);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setPicked(next);
  };
  const act = (run: (ids: string[]) => void, ids: string[]) => {
    run(ids);
    toggle(ids, false);
    setOpen(null);
  };
  const askErase = (ids: string[]) => {
    setErasing(ids);
    dialog.current?.showModal();
  };

  const info: ReportInfo = { title: copy.title, period: periodLabel, filters: describe };
  const runExport = async (type: 'excel' | 'pdf') => {
    setExportFailed(false);
    if (type === 'pdf' && needsPrint(sorted)) return setPrinting(true);
    setBusy(type);
    try {
      await (type === 'excel' ? exportExcel(sorted, info) : exportPdf(sorted, info));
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

  const sortHead = (key: SortKey, label: string) => (
    <th aria-sort={sort.key === key ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort((s) => (s.key === key ? { key, asc: !s.asc } : { key, asc: key !== 'created_at' }))}>
        {label}
        <span aria-hidden="true">{sort.key === key ? (sort.asc ? '↑' : '↓') : ''}</span>
      </button>
    </th>
  );

  return (
    <div className="list-page">
      <h1 className="print-only">
        Praneeta Developers: {info.title}
        <small>
          {info.period}, {sorted.length} {copy.many}
          {info.filters && `, ${info.filters}`}
        </small>
      </h1>

      <FilterBar value={filters} onChange={onFilters} pages={pages} forms={forms} active={active} />

      <section className="card list">
        <div className="tools">
          <input
            type="search"
            placeholder={full ? 'Search name, phone, email…' : 'Search email…'}
            aria-label="Search"
            value={filters.search}
            onChange={(e) => onFilters({ ...filters, search: e.target.value })}
          />
          <p role="status">
            {chosen.length
              ? `${chosen.length} selected`
              : `${sorted.length.toLocaleString('en-IN')} ${sorted.length === 1 ? copy.one : copy.many}`}
          </p>
          <div className="actions">
            {chosen.length > 0 ? (
              <>
                {kind === 'trash' && (
                  <button type="button" className="btn" onClick={() => act(onRestore, chosen)}>
                    Restore
                  </button>
                )}
                <button type="button" className="btn danger" onClick={() => (kind === 'trash' ? askErase(chosen) : act(onTrash, chosen))}>
                  {kind === 'trash' ? 'Delete forever' : 'Delete'}
                </button>
                <button type="button" className="link" onClick={() => setPicked(new Set())}>
                  Cancel
                </button>
              </>
            ) : (
              kind !== 'trash' && (
                <>
                  <button type="button" className="btn" disabled={!sorted.length || Boolean(busy)} onClick={() => void runExport('excel')}>
                    {busy === 'excel' ? 'Preparing…' : 'Export Excel'}
                  </button>
                  <button type="button" className="btn" disabled={!sorted.length || Boolean(busy)} onClick={() => void runExport('pdf')}>
                    {busy === 'pdf' ? 'Preparing…' : 'Export PDF'}
                  </button>
                </>
              )
            )}
          </div>
        </div>
        {kind === 'trash' && leads.length > 0 && <p className="note">Entries are deleted forever 30 days after they were moved here.</p>}
        {exportFailed && (
          <p className="problem" role="alert">
            The file could not be created. Check your connection and try again.
          </p>
        )}

        <div className="table-scroll" ref={scroller}>
          {sorted.length === 0 ? (
            <div className="empty">
              <p>{leads.length === 0 ? copy.empty : 'Nothing matches this period and these filters.'}</p>
              {leads.length > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => onFilters({ ...filters, period: 'all', form: '', page: '', channel: '', search: '' })}
                >
                  Show everything
                </button>
              )}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th className="pick no-print">
                    <input type="checkbox" aria-label="Select all on this page" checked={allOnPage} onChange={(e) => toggle(rows.map((l) => l.id), e.target.checked)} />
                  </th>
                  {sortHead('created_at', 'Received')}
                  {full && sortHead('name', 'Name')}
                  <th>{full ? 'Contact' : 'Email'}</th>
                  {full && sortHead('form', 'Form')}
                  {full && sortHead('interest', 'Interested in')}
                  {sortHead('source', full ? 'Came from page' : 'Signed up on')}
                  <th className="no-print">
                    <span className="sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => {
                  const isOpen = open === l.id || printing;
                  const who = l.name || l.email;
                  return (
                    <Fragment key={l.id}>
                      <tr className={`${isOpen ? 'is-open' : ''}${picked.has(l.id) ? ' is-picked' : ''}`}>
                        <td className="pick no-print">
                          <input type="checkbox" aria-label={`Select ${who}`} checked={picked.has(l.id)} onChange={(e) => toggle([l.id], e.target.checked)} />
                        </td>
                        <td data-label="Received">
                          <span className="nowrap">{formatDate(l.created_at)}</span>
                          <small>
                            {formatTime(l.created_at)}
                            {seen && l.created_at > seen && <mark>New</mark>}
                          </small>
                        </td>
                        {full && (
                          <td data-label="Name" className="name">
                            <span>{l.name}</span>
                          </td>
                        )}
                        <td data-label={full ? 'Contact' : 'Email'}>
                          {l.phone && (
                            <a className="nowrap" href={`tel:${l.phone.replace(/[^\d+]/g, '')}`}>
                              {l.phone}
                            </a>
                          )}
                          <a className="mail" href={`mailto:${l.email}`}>
                            {l.email}
                          </a>
                        </td>
                        {full && (
                          <>
                            <td data-label="Form">
                              <span className="tag nowrap">
                                <i style={{ background: FORM_COLOR[l.form] }} />
                                {FORM_LABEL[l.form]}
                              </span>
                            </td>
                            <td data-label="Interested in">
                              <span>{l.interest}</span>
                            </td>
                          </>
                        )}
                        <td data-label={full ? 'Came from page' : 'Signed up on'}>
                          <span>{pageLabel(l.source_page)}</span>
                        </td>
                        <td className="row-actions no-print">
                          <button type="button" className="link" aria-expanded={isOpen} onClick={() => setOpen(open === l.id ? null : l.id)}>
                            {isOpen ? 'Close' : 'Details'}
                          </button>
                          {kind === 'trash' ? (
                            <button type="button" className="link" onClick={() => act(onRestore, [l.id])}>
                              Restore
                            </button>
                          ) : (
                            <button type="button" className="link quiet" aria-label={`Delete ${who}`} onClick={() => act(onTrash, [l.id])}>
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="detail">
                          <td className="no-print" />
                          <td colSpan={full ? 7 : 4}>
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
        </div>

        {pageCount > 1 && (
          <div className="pager no-print">
            <button type="button" className="btn" disabled={current === 0} onClick={() => setPageNo(current - 1)}>
              Previous
            </button>
            <span>
              Page {current + 1} of {pageCount}
            </span>
            <button type="button" className="btn" disabled={current >= pageCount - 1} onClick={() => setPageNo(current + 1)}>
              Next
            </button>
          </div>
        )}
      </section>

      <dialog ref={dialog} aria-labelledby="erase-title">
        <h2 id="erase-title">
          Delete {erasing.length} {erasing.length === 1 ? copy.one : copy.many} forever?
        </h2>
        <p>This cannot be undone.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => dialog.current?.close()}>
            Keep
          </button>
          <button
            type="button"
            className="btn danger solid"
            onClick={() => {
              dialog.current?.close();
              act(onErase, erasing);
            }}
          >
            Delete forever
          </button>
        </div>
      </dialog>
    </div>
  );
}
