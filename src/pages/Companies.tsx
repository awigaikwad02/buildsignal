import { useMemo, useState } from 'react'
import { Building2, ChevronDown, Search } from 'lucide-react'
import type { AppCtx } from '../App'
import { companies } from '../lib/data'
import { formatUsd } from '../lib/scoring'
import { Chip, Empty, PageHeader, ScoreBadge } from '../components/ui'

const ROLES = [...new Set(companies.flatMap((c) => c.roles))].sort()

export default function Companies({ ctx }: { ctx: AppCtx }) {
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [limit, setLimit] = useState(30)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return companies.filter((c) => (!s || c.name.toLowerCase().includes(s)) && (!role || c.roles.includes(role)))
  }, [q, role])

  return (
    <>
      <PageHeader eyebrow="Company directory" title="Who is building">
        <p className="max-w-md text-sm text-ink-3">
          Derived only from business names listed on the permit records. No scraped or enriched contact data.
        </p>
      </PageHeader>

      <div className="card mb-4 flex flex-col gap-3 p-4 sm:flex-row">
        <label className="relative flex-1">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${companies.length} companies…`}
            className="w-full rounded-lg border border-line bg-panel-2 py-2.5 pr-3 pl-9 text-sm outline-none placeholder:text-ink-3 focus:border-accent"
          />
        </label>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="select rounded-lg border border-line bg-panel px-3 py-2.5 text-sm outline-none focus:border-accent">
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <Empty icon={<Building2 size={22} />} title="No companies found">
          Try another name or role.
        </Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.slice(0, limit).map((c) => {
            const isOpen = open === c.name
            return (
              <div key={c.name} className={`card overflow-hidden transition ${isOpen ? 'border-accent/50' : ''}`}>
                <button onClick={() => setOpen(isOpen ? null : c.name)} className="flex w-full items-center gap-3.5 p-4 text-left">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-sm font-semibold text-accent">
                    {c.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div title={c.name} className={`text-sm font-medium ${isOpen ? '' : 'truncate'}`}>{c.name}</div>
                    <div className="truncate text-xs text-ink-3">{c.roles.join(' · ')}</div>
                  </div>
                  <div className="hidden w-11 shrink-0 text-right sm:block">
                    <div className="text-sm font-medium tabular-nums">{c.projects.length}</div>
                    <div className="text-[11px] text-ink-3">permit{c.projects.length > 1 ? 's' : ''}</div>
                  </div>
                  <div className="hidden w-14 shrink-0 text-right sm:block">
                    <div className="text-sm font-medium tabular-nums">{c.totalValue ? formatUsd(c.totalValue) : '-'}</div>
                    <div className="text-[11px] text-ink-3">reported</div>
                  </div>
                  <ChevronDown size={17} className={`shrink-0 text-ink-3 transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="fade border-t border-line bg-panel-2/50 px-4 py-3">
                    <div className="mb-2 flex flex-wrap gap-2">
                      {c.cities.map((x) => (
                        <Chip key={x}>{x}</Chip>
                      ))}
                      <Chip>Avg. score {c.avgScore}</Chip>
                    </div>
                    <ul className="divide-y divide-line">
                      {c.projects.map((p) => (
                        <li key={p.id}>
                          <button onClick={() => ctx.open(p.id)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-accent">
                            <span className="min-w-0">
                              <span className="block truncate">{p.address}</span>
                              <span className="block truncate text-xs text-ink-3">
                                {p.category} · {p.area}
                              </span>
                            </span>
                            <ScoreBadge score={p.score} compact />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
      {list.length > limit && (
        <div className="mt-5 text-center">
          <button onClick={() => setLimit(limit + 30)} className="rounded-lg border border-line bg-panel px-4 py-2 text-sm font-medium text-ink-2 hover:text-ink">
            Show more ({list.length - limit} remaining)
          </button>
        </div>
      )}
    </>
  )
}
