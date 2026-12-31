import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FORM_LABEL, type Bucket, type LeadForm } from './data';

export const FORM_COLOR: Record<LeadForm, string> = {
  enquiry: '#1f7a4d',
  partner: '#e0951f',
  popup: '#c2487f',
  newsletter: '#2f74c0',
};
export const CHANNEL_COLOR: Record<string, string> = {
  Direct: '#1f7a4d',
  'Search engine': '#e0951f',
  'Social media': '#2f74c0',
  'Other website': '#c2487f',
};

const percent = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}%` : '0%');

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ width: e.contentRect.width, height: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Round axis steps so whole leads are never shown as fractions. */
function axisTicks(max: number) {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
  const step = steps.find((s) => max / s <= 4) || Math.ceil(max / 4);
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}

function columnPath(x: number, y: number, w: number, h: number, rounded: boolean) {
  const r = rounded ? Math.min(4, w / 2, h) : 0;
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export function TimeChart({ buckets, forms }: { buckets: Bucket[]; forms: LeadForm[] }) {
  const [ref, { width, height }] = useSize();
  const [active, setActive] = useState<number | null>(null);

  const pad = { top: 14, right: 6, bottom: 28, left: 34 };
  const plotW = Math.max(0, width - pad.left - pad.right);
  const plotH = Math.max(0, height - pad.top - pad.bottom);
  const ticks = axisTicks(Math.max(1, ...buckets.map((b) => b.total)));
  const max = ticks[ticks.length - 1];
  const band = plotW / buckets.length;
  const barW = Math.min(24, Math.max(2, band * 0.62));
  const y = (v: number) => pad.top + plotH - (v / max) * plotH;
  const labelEvery = Math.max(1, Math.ceil(62 / band));
  const hovered = active !== null ? buckets[active] : undefined;

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setActive(null)}>
      {width > 0 && height > 0 && (
        <svg width={width} height={height} role="img" aria-label="Leads over time">
          {ticks.map((t) => (
            <g key={t}>
              <line className="grid" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
              <text className="axis" x={pad.left - 9} y={y(t) + 4} textAnchor="end">
                {t.toLocaleString('en-IN')}
              </text>
            </g>
          ))}
          {buckets.map((b, i) => {
            const x = pad.left + i * band + (band - barW) / 2;
            const shown = forms.filter((f) => b.counts[f]);
            let base = 0;
            return (
              <g key={b.key}>
                {active === i && <rect className="band" x={pad.left + i * band} y={pad.top} width={band} height={plotH} />}
                {shown.map((f, k) => {
                  const from = base;
                  base += b.counts[f] || 0;
                  const gap = k > 0 ? 2 : 0;
                  const h = Math.max(1, y(from) - y(base) - gap);
                  return <path key={f} d={columnPath(x, y(base), barW, h, k === shown.length - 1)} fill={FORM_COLOR[f]} />;
                })}
                {i % labelEvery === 0 && pad.left + (i + 0.5) * band + 24 <= width && (
                  <text className="axis" x={pad.left + i * band + band / 2} y={height - 8} textAnchor="middle">
                    {b.label}
                  </text>
                )}
                <rect
                  x={pad.left + i * band}
                  y={pad.top}
                  width={band}
                  height={plotH + pad.bottom}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                />
              </g>
            );
          })}
        </svg>
      )}
      {hovered && active !== null && (
        <div
          className="tip"
          style={{ left: Math.min(Math.max(pad.left + (active + 0.5) * band, 88), width - 88), top: Math.max(0, y(hovered.total) - 12) }}
        >
          <b>{hovered.title}</b>
          {forms.map((f) => (
            <span key={f}>
              <i style={{ background: FORM_COLOR[f] }} />
              {FORM_LABEL[f]}
              <em>{hovered.counts[f] || 0}</em>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export interface Slice {
  label: string;
  count: number;
  color: string;
}

export function PieChart({ slices, unit }: { slices: Slice[]; unit: string }) {
  const [active, setActive] = useState<string | null>(null);
  const total = slices.reduce((n, s) => n + s.count, 0);
  const focus = slices.find((s) => s.label === active);
  const R = 62;
  const C = 2 * Math.PI * R;
  const present = slices.filter((s) => s.count > 0);
  const gap = present.length > 1 ? 2.5 : 0;
  let start = 0;

  return (
    <div className="pie">
      <svg viewBox="0 0 160 160" role="img" aria-label={slices.map((s) => `${s.label} ${s.count}`).join(', ')}>
        {total === 0 && <circle cx="80" cy="80" r={R} className="pie-empty" />}
        {present.map((s) => {
          const len = (s.count / total) * C;
          const offset = start;
          start += len;
          return (
            <circle
              key={s.label}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth={26}
              strokeDasharray={`${Math.max(1, len - gap)} ${C}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
              opacity={active && active !== s.label ? 0.3 : 1}
              onMouseEnter={() => setActive(s.label)}
              onMouseLeave={() => setActive(null)}
            />
          );
        })}
        <text x="80" y="80" className="pie-value" textAnchor="middle">
          {focus ? percent(focus.count, total) : total.toLocaleString('en-IN')}
        </text>
        <text x="80" y="98" className="pie-unit" textAnchor="middle">
          {focus ? `${focus.count} of ${total}` : unit}
        </text>
      </svg>
      <ul>
        {slices.map((s) => (
          <li key={s.label} onMouseEnter={() => setActive(s.label)} onMouseLeave={() => setActive(null)}>
            <i style={{ background: s.color }} />
            <span>{s.label}</span>
            <b>{s.count.toLocaleString('en-IN')}</b>
            <em>{percent(s.count, total)}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ rows, onPick }: { rows: { label: string; count: number }[]; onPick: (label: string) => void }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label}>
          <button type="button" onClick={() => onPick(r.label)} title={`Show the leads from ${r.label}`}>
            <span className="bars-label">{r.label}</span>
            <span className="bars-track">
              <i style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <b>{r.count.toLocaleString('en-IN')}</b>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Legend({ forms }: { forms: LeadForm[] }): ReactNode {
  if (forms.length < 2) return null;
  return (
    <div className="legend">
      {forms.map((f) => (
        <span key={f}>
          <i style={{ background: FORM_COLOR[f] }} />
          {FORM_LABEL[f]}
        </span>
      ))}
    </div>
  );
}
