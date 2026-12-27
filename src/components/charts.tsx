import type { ReactNode } from 'react'

/** Shared tooltip shell so every chart hover looks the same. */
export function TipBox({ title, rows }: { title: ReactNode; rows: { label: string; value: ReactNode; color?: string }[] }) {
  return (
    <div className="min-w-[160px] rounded-lg border border-line bg-panel px-3 py-2 text-xs shadow-xl shadow-black/20">
      <div className="mb-1.5 font-semibold text-ink">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 py-0.5 text-ink-2">
          <span className="flex items-center gap-1.5">
            {r.color && <span className="h-2 w-2 rounded-sm" style={{ background: r.color }} />}
            {r.label}
          </span>
          <span className="font-medium text-ink tabular-nums">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export function ChartCard({ title, subtitle, children, right, className = '' }: { title: string; subtitle?: string; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={`card flex min-w-0 flex-col p-5 ${className}`}>
      <div className="mb-4">
        <div className="flex min-h-6 items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {right}
        </div>
        {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

export interface BarRow {
  label: string
  count: number
  color?: string
  /** Shown on hover. */
  tip?: ReactNode
}

/** Horizontal bars with level labels: every label shares one column, every bar starts on the same line. */
export function BarList({ rows }: { rows: BarRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <ul className="grid flex-1 grid-cols-[max-content_minmax(0,1fr)_max-content] content-between gap-x-3 text-xs">
      {rows.map((r) => (
        <li key={r.label} className="group relative col-span-3 grid grid-cols-subgrid items-center py-[5px]">
          <span className="whitespace-nowrap text-ink-2 transition-colors group-hover:text-ink">{r.label}</span>
          <span className="h-3 rounded-[3px] bg-panel-2">
            <span
              className="block h-full rounded-[3px] transition-[width] duration-500"
              style={{ width: `${(r.count / max) * 100}%`, background: r.color ?? 'var(--bar)' }}
            />
          </span>
          <span className="text-right font-medium text-ink tabular-nums">{r.count}</span>
          {r.tip && <div className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 group-hover:block">{r.tip}</div>}
        </li>
      ))}
    </ul>
  )
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex shrink-0 gap-3 text-xs text-ink-2">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

export const axis = { stroke: 'var(--ink-3)', fontSize: 11, tickLine: false, axisLine: false } as const
export const CITY_COLOR: Record<string, string> = { Chicago: 'var(--series-1)', 'New York': 'var(--series-2)' }
