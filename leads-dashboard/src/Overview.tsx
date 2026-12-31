import { useMemo, useState } from 'react';
import { BarList, CHANNEL_COLOR, FORM_COLOR, Legend, PieChart, TimeChart } from './charts';
import {
  CHANNELS,
  FORM_LABEL,
  addDays,
  canGroupBy,
  channelOf,
  countBy,
  dayOf,
  formatDay,
  formatDate,
  formatTime,
  groupByTime,
  pageLabel,
  today,
  type Grouping,
  type Lead,
  type LeadForm,
} from './data';
import { FilterBar, useFiltered, type FilterValues } from './filters';

export const LEAD_FORMS: LeadForm[] = ['enquiry', 'partner', 'popup'];
const GROUPINGS: { id: Grouping; label: string }[] = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
];

function Tile({ label, value, before, note }: { label: string; value: number; before?: number; note: string }) {
  const diff = before === undefined ? 0 : value - before;
  return (
    <div className="tile">
      <span>{label}</span>
      <strong>{value.toLocaleString('en-IN')}</strong>
      <small className={diff > 0 ? 'up' : ''}>
        {before === undefined ? note : diff === 0 ? `Same as ${note}` : `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'} than ${note}`}
      </small>
    </div>
  );
}

interface Props {
  leads: Lead[];
  signUps: number;
  filters: FilterValues;
  onFilters: (f: FilterValues) => void;
  onShowPage: (page: string) => void;
  onShowAll: () => void;
}

export function Overview({ leads, signUps, filters, onFilters, onShowPage, onShowAll }: Props) {
  const [grouping, setGrouping] = useState<Grouping>('day');
  const { shown, pages, range, firstDay, periodLabel, active } = useFiltered(leads, filters);
  const now = today();
  const between = (a: string, b: string) => leads.filter((l) => dayOf(l.created_at) >= a && dayOf(l.created_at) <= b).length;

  const group: Grouping = canGroupBy(grouping, range) ? grouping : 'week';
  const { from, to } = range;
  const buckets = useMemo(() => groupByTime(shown, { from, to }, group), [shown, from, to, group]);
  const forms = filters.form ? [filters.form] : LEAD_FORMS;
  const channels = countBy(shown, channelOf);
  const byPage = countBy(shown, (l) => pageLabel(l.source_page));
  const latest = [...shown].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);

  return (
    <div className="overview">
      <section className="tiles" aria-label="Totals">
        <Tile label="Today" value={between(now, now)} before={between(addDays(now, -1), addDays(now, -1))} note="yesterday" />
        <Tile label="Last 7 days" value={between(addDays(now, -6), now)} before={between(addDays(now, -13), addDays(now, -7))} note="the week before" />
        <Tile label="Last 30 days" value={between(addDays(now, -29), now)} before={between(addDays(now, -59), addDays(now, -30))} note="the 30 before" />
        <Tile label="All leads" value={leads.length} note={leads.length ? `Since ${formatDay(firstDay)}` : 'Nothing received yet'} />
        <Tile label="Newsletter" value={signUps} note="Sign-ups in total" />
      </section>

      <FilterBar value={filters} onChange={onFilters} pages={pages} forms={LEAD_FORMS} active={active} />

      <article className="card area-time">
        <div className="card-head">
          <div>
            <h2>Leads over time</h2>
            <p>
              {shown.length.toLocaleString('en-IN')} {shown.length === 1 ? 'lead' : 'leads'}, {periodLabel}
            </p>
          </div>
          <Legend forms={forms} />
          <div className="seg small" role="group" aria-label="Group by">
            {GROUPINGS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                disabled={!canGroupBy(g.id, range)}
                title={canGroupBy(g.id, range) ? undefined : 'Choose a shorter period to see single days'}
                onClick={() => setGrouping(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
        <TimeChart buckets={buckets} forms={forms} />
      </article>

      <article className="card area-pages">
        <h2>Pages that bring leads</h2>
        {byPage.length ? <BarList rows={byPage} onPick={onShowPage} /> : <p className="none">Nothing in this period.</p>}
      </article>

      <article className="card area-form">
        <h2>Which form they used</h2>
        <PieChart
          unit="leads"
          slices={LEAD_FORMS.map((f) => ({ label: FORM_LABEL[f], count: shown.filter((l) => l.form === f).length, color: FORM_COLOR[f] }))}
        />
      </article>

      <article className="card area-channel">
        <h2>How they found the site</h2>
        <PieChart
          unit="leads"
          slices={CHANNELS.map((label) => ({ label, count: channels.find((c) => c.label === label)?.count || 0, color: CHANNEL_COLOR[label] }))}
        />
      </article>

      <article className="card area-latest">
        <div className="card-head">
          <h2>Latest leads</h2>
          <button type="button" className="link" onClick={onShowAll}>
            See all
          </button>
        </div>
        {latest.length ? (
          <ul className="latest">
            {latest.map((l) => (
              <li key={l.id}>
                <b>{l.name}</b>
                <a href={`tel:${l.phone.replace(/[^\d+]/g, '')}`}>{l.phone}</a>
                <time dateTime={l.created_at}>
                  {dayOf(l.created_at) === now ? formatTime(l.created_at) : formatDate(l.created_at).replace(/ \d{4}$/, '')}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="none">{leads.length ? 'Nothing in this period.' : 'No leads yet. New ones appear within a minute.'}</p>
        )}
      </article>
    </div>
  );
}
