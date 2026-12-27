import type { ReactNode } from 'react'
import { Bookmark, BookmarkCheck } from 'lucide-react'
import type { Score } from '../lib/types'

const tierStyle: Record<Score['tier'], string> = {
  High: 'bg-cyan-500/15 text-cyan-900 ring-cyan-500/30 dark:text-cyan-300',
  Medium: 'bg-blue-500/12 text-blue-700 ring-blue-500/25 dark:text-blue-300',
  Low: 'bg-slate-500/12 text-slate-600 ring-slate-500/25 dark:bg-white/8 dark:text-neutral-300 dark:ring-white/15',
}

export function ScoreBadge({ score, compact = false }: { score: Score; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset tabular-nums ${tierStyle[score.tier]}`}>
      <span>{score.total}</span>
      {!compact && <span className="font-medium opacity-80">{score.tier}</span>}
    </span>
  )
}

export function ScoreBar({ value, max = 100 }: { value: number; max?: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
      <div
        className="h-full rounded-full bg-gradient-to-r from-accent-2 to-accent transition-[width] duration-700"
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  )
}

export function ScoreRing({ value, size = 96 }: { value: number; size?: number }) {
  const r = size / 2 - 7
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" role="img" aria-label={`Opportunity score ${value} of 100`}>
      <defs>
        <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent-2)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ring)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)' }}
      />
      <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" className="fill-ink tabular-nums" fontSize={size * 0.28} fontWeight={600}>
        {value}
      </text>
      <text x="50%" y="70%" textAnchor="middle" className="fill-ink-3" fontSize={size * 0.11}>
        / 100
      </text>
    </svg>
  )
}

export function Chip({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border border-line bg-panel-2 px-2 py-0.5 text-xs text-ink-2 ${className}`}>
      {children}
    </span>
  )
}

export function SaveButton({ saved, onToggle, label = false }: { saved: boolean; onToggle: () => void; label?: boolean }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      aria-pressed={saved}
      title={saved ? 'Remove from saved' : 'Save project'}
      aria-label={saved ? 'Saved. Remove from saved' : 'Save project'}
      className={`inline-flex items-center gap-1.5 rounded-lg p-1.5 text-sm font-medium transition ${
        saved ? 'text-accent' : 'text-ink-3 hover:bg-panel-2 hover:text-ink'
      } ${label ? 'border border-line px-2.5 py-2 sm:px-3' : ''}`}
    >
      {saved ? <BookmarkCheck size={label ? 16 : 17} /> : <Bookmark size={label ? 16 : 17} />}
      {label && <span className="hidden sm:inline">{saved ? 'Saved' : 'Save project'}</span>}
    </button>
  )
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-accent/10 text-accent">{icon}</div>
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1 max-w-sm text-sm text-ink-3">{children}</div>
    </div>
  )
}
