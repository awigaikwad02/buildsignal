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
          <span className="font-mono font-medium text-ink tabular-nums">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export function ChartCard({ title, subtitle, children, right, className = '' }: { title: string; subtitle?: string; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  )
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-ink-2">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

export const axis = { stroke: 'var(--ink-3)', fontSize: 11, tickLine: false, axisLine: false } as const
export const CITY_COLOR: Record<string, string> = { Chicago: 'var(--series-1)', 'New York': 'var(--series-2)' }
