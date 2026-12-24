import { useMemo } from 'react';
import { Select } from './Select';
import {
  CHANNELS,
  FORM_LABEL,
  PERIODS,
  addDays,
  channelOf,
  countBy,
  dayOf,
  pageLabel,
  periodRange,
  rangeLabel,
  today,
  type Lead,
  type LeadForm,
  type PeriodId,
  type Range,
} from './data';

export interface FilterValues {
  period: PeriodId;
  custom: Range;
  form: LeadForm | '';
  page: string;
  channel: string;
  search: string;
}

export const startFilters = (period: PeriodId): FilterValues => ({
  period,
  custom: { from: addDays(today(), -6), to: today() },
  form: '',
  page: '',
  channel: '',
  search: '',
});

/** Applies a set of filters to leads and describes the result. */
export function useFiltered(leads: Lead[], f: FilterValues) {
  const firstDay = useMemo(
    () => leads.reduce((min, l) => (dayOf(l.created_at) < min ? dayOf(l.created_at) : min), today()),
    [leads]
  );
  const { from, to } = periodRange(f.period, f.custom, firstDay);
  const pages = useMemo(() => countBy(leads, (l) => pageLabel(l.source_page)).map((p) => p.label), [leads]);
  const shown = useMemo(() => {
    const q = f.search.trim().toLowerCase();
    return leads.filter((l) => {
      const day = dayOf(l.created_at);
      return (
        day >= from &&
        day <= to &&
        (!f.form || l.form === f.form) &&
        (!f.page || pageLabel(l.source_page) === f.page) &&
        (!f.channel || channelOf(l) === f.channel) &&
        (!q || `${l.name} ${l.email} ${l.phone} ${l.phone.replace(/\D/g, '')} ${l.interest} ${l.message}`.toLowerCase().includes(q))
      );
    });
  }, [leads, from, to, f.form, f.page, f.channel, f.search]);

  return {
    shown,
    pages,
    firstDay,
    range: { from, to } as Range,
    periodLabel: rangeLabel({ from, to }),
    describe: [f.form && FORM_LABEL[f.form], f.page && `From: ${f.page}`, f.channel, f.search && `Search: ${f.search}`]
      .filter(Boolean)
      .join(', '),
    active: Boolean(f.form || f.page || f.channel || f.search),
  };
}

const withAll = (all: string, names: readonly string[]) => [
  { value: '', label: all },
  ...names.map((n) => ({ value: n, label: n })),
];

interface BarProps {
  value: FilterValues;
  onChange: (f: FilterValues) => void;
  pages: string[];
  forms: LeadForm[];
  active: boolean;
}

export function FilterBar({ value, onChange, pages, forms, active }: BarProps) {
  const set = (part: Partial<FilterValues>) => onChange({ ...value, ...part });
  const now = today();
  return (
    <section className="filters" aria-label="Filters">
      <div className="seg" role="group" aria-label="Period">
        {PERIODS.map((p) => (
          <button key={p.id} type="button" aria-pressed={value.period === p.id} onClick={() => set({ period: p.id })}>
            {p.label}
          </button>
        ))}
      </div>
      {value.period === 'custom' && (
        <div className="dates">
          <input type="date" aria-label="From date" value={value.custom.from} max={now} onChange={(e) => e.target.value && set({ custom: { ...value.custom, from: e.target.value } })} />
          <span>to</span>
          <input type="date" aria-label="To date" value={value.custom.to} max={now} onChange={(e) => e.target.value && set({ custom: { ...value.custom, to: e.target.value } })} />
        </div>
      )}
      {forms.length > 1 && (
        <Select
          label="Form"
          value={value.form}
          onChange={(v) => set({ form: v as LeadForm | '' })}
          options={[{ value: '', label: 'All forms' }, ...forms.map((f) => ({ value: f, label: FORM_LABEL[f] }))]}
        />
      )}
      <Select label="Page" value={value.page} onChange={(page) => set({ page })} options={withAll('All pages', pages)} />
      <Select label="How they found the site" value={value.channel} onChange={(channel) => set({ channel })} options={withAll('All sources', CHANNELS)} />
      {active && (
        <button type="button" className="link" onClick={() => set({ form: '', page: '', channel: '', search: '' })}>
          Clear filters
        </button>
      )}
    </section>
  );
}
