import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import type { AppCtx } from '../App'
import { areas, categories, permits } from '../lib/data'
import { fmtDate, useLocalStorage } from '../lib/hooks'
import { formatUsd } from '../lib/scoring'
import type { ScoredPermit } from '../lib/types'
import { Chip, Empty, PageHeader, SaveButton, ScoreBadge } from '../components/ui'

type SortKey = 'address' | 'area' | 'category' | 'issuedDate' | 'reportedCost' | 'score'
const PAGE = 20
const dates = permits.map((p) => p.issuedDate).sort()
const MIN_DATE = dates[0]
const MAX_DATE = dates[dates.length - 1]

interface Filters {
  q: string
  category: string
  area: string
  from: string
  to: string
  tier: string
}
const EMPTY: Filters = { q: '', category: '', area: '', from: MIN_DATE, to: MAX_DATE, tier: '' }

export default function Explorer({ ctx }: { ctx: AppCtx }) {
  const [f, setF] = useLocalStorage<Filters>('bs-filters', EMPTY)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'score', dir: -1 })
  const [page, setPage] = useState(0)
  const [showFilters, setShowFilters] = useState(false)

  const set = (patch: Partial<Filters>) => {
    setF({ ...f, ...patch })
    setPage(0)
  }

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase()
    const out = permits.filter(
      (p) =>
        (!q ||
          `${p.address} ${p.description} ${p.permitNumber} ${p.area} ${p.neighborhood ?? ''} ${p.companies.map((c) => c.name).join(' ')}`
            .toLowerCase()
            .includes(q)) &&
        (!f.category || p.category === f.category) &&
        (!f.area || (f.area.includes(' · ') ? `${p.city} · ${p.area}` === f.area : p.city === f.area)) &&
        (!f.from || p.issuedDate >= f.from) &&
        (!f.to || p.issuedDate <= f.to) &&
        (!f.tier || p.score.tier === f.tier),
    )
    const val = (p: ScoredPermit) => (sort.key === 'score' ? p.score.total : sort.key === 'reportedCost' ? (p.reportedCost ?? -1) : p[sort.key])
    return out.sort((a, b) => {
      const x = val(a)
      const y = val(b)
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || b.score.total - a.score.total
    })
  }, [f, sort])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const view = rows.slice(page * PAGE, page * PAGE + PAGE)
  const activeCount = [f.q, f.category, f.area, f.tier].filter(Boolean).length + (f.from !== MIN_DATE || f.to !== MAX_DATE ? 1 : 0)

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === 'address' || key === 'area' || key === 'category' ? 1 : -1 }))

  const exportCsv = () => {
    const head = ['permit_id', 'city', 'area', 'address', 'category', 'issued_date', 'status', 'reported_cost', 'opportunity_score', 'tier', 'companies', 'description', 'source_url']
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = rows.map((p) =>
      [p.permitNumber, p.city, p.area, p.address, p.category, p.issuedDate, p.status, p.reportedCost, p.score.total, p.score.tier, p.companies.map((c) => `${c.name} (${c.role})`).join('; '), p.description, p.sourceUrl]
        .map(esc)
        .join(','),
    )
    const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `buildsignal-permits-${rows.length}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const field = 'w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm text-ink outline-none focus:border-accent'

  return (
    <>
      <PageHeader eyebrow="Construction explorer" title="Search every permit">
        <button onClick={exportCsv} className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3.5 py-2 text-sm font-medium text-ink-2 transition hover:border-accent hover:text-ink">
          <Download size={15} /> Export {rows.length} as CSV
        </button>
      </PageHeader>

      <div className="card mb-4 p-4">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
            <input
              value={f.q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Search address, description, company, permit #…"
              className="w-full rounded-lg border border-line bg-panel-2 py-2.5 pr-3 pl-9 text-sm outline-none placeholder:text-ink-3 focus:border-accent"
            />
          </label>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`flex items-center gap-2 rounded-lg border px-3 text-sm font-medium lg:hidden ${showFilters ? 'border-accent text-accent' : 'border-line text-ink-2'}`}
          >
            <SlidersHorizontal size={15} />
            {activeCount > 0 && <span className="rounded-full bg-accent/15 px-1.5 text-xs text-accent">{activeCount}</span>}
          </button>
        </div>
        <div className={`mt-3 grid-cols-2 gap-3 md:grid-cols-3 lg:grid lg:grid-cols-6 ${showFilters ? 'grid' : 'hidden'}`}>
          <Field label="Category">
            <select className={`select ${field}`} value={f.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Location">
            <select className={`select ${field}`} value={f.area} onChange={(e) => set({ area: e.target.value })}>
              <option value="">All locations</option>
              <option value="Chicago">Chicago, all areas</option>
              <option value="New York">New York, all boroughs</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>
          <Field label="Issued from">
            <input type="date" className={field} min={MIN_DATE} max={MAX_DATE} value={f.from} onChange={(e) => set({ from: e.target.value })} />
          </Field>
          <Field label="Issued to">
            <input type="date" className={field} min={MIN_DATE} max={MAX_DATE} value={f.to} onChange={(e) => set({ to: e.target.value })} />
          </Field>
          <Field label="Score tier">
            <select className={`select ${field}`} value={f.tier} onChange={(e) => set({ tier: e.target.value })}>
              <option value="">All tiers</option>
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
          </Field>
          <div className="flex items-end">
            <button
              disabled={!activeCount}
              onClick={() => {
                setF(EMPTY)
                setPage(0)
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-sm text-ink-2 transition enabled:hover:text-ink disabled:opacity-40"
            >
              <X size={14} /> Clear filters
            </button>
          </div>
        </div>
      </div>

      <div className="mb-3 text-sm text-ink-3">
        Showing <span className="font-medium text-ink">{rows.length}</span> of {permits.length} permits
      </div>

      {rows.length === 0 ? (
        <Empty icon={<SearchX size={22} />} title="No permits match these filters">
          Try a broader search or clear the filters.
        </Empty>
      ) : (
        <>
          {/* desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-panel-2/70 text-left text-xs font-medium tracking-wide text-ink-3 uppercase">
                  <tr>
                    <Th k="address" sort={sort} onSort={toggleSort}>Project / permit</Th>
                    <Th k="area" sort={sort} onSort={toggleSort}>Location</Th>
                    <Th k="category" sort={sort} onSort={toggleSort} className="hidden lg:table-cell">Type</Th>
                    <Th k="issuedDate" sort={sort} onSort={toggleSort}>Issued · status</Th>
                    <th className="hidden px-3 py-3 min-[1440px]:table-cell">Companies</th>
                    <Th k="reportedCost" sort={sort} onSort={toggleSort} right>Value</Th>
                    <Th k="score" sort={sort} onSort={toggleSort}>Score</Th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {view.map((p) => (
                    <tr key={p.id} onClick={() => ctx.open(p.id)} className="cursor-pointer transition hover:bg-panel-2/70">
                      <td className="w-full max-w-0 py-3 pr-3 pl-4">
                        <div className="truncate font-medium">{p.address}</div>
                        <div className="truncate text-xs text-ink-3" title={p.description}>
                          <span className="font-mono">#{p.permitNumber}</span> · {p.description}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div>{p.area}</div>
                        <div className="text-xs text-ink-3">{p.city}</div>
                      </td>
                      <td className="hidden px-3 py-3 text-[13px] whitespace-nowrap text-ink-2 lg:table-cell">
                        {p.category}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="text-ink-2">{fmtDate(p.issuedDate)}</div>
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-3">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          {p.status}
                        </span>
                      </td>
                      <td className="hidden max-w-[180px] min-w-[150px] px-3 py-3 text-xs text-ink-2 min-[1440px]:table-cell">
                        {p.companies.length ? (
                          <>
                            <div className="truncate">{p.companies[0].name}</div>
                            {p.companies.length > 1 && <div className="text-ink-3">+{p.companies.length - 1} more</div>}
                          </>
                        ) : (
                          <span className="text-ink-3">None listed</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums">{p.reportedCost ? formatUsd(p.reportedCost) : '-'}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <ScoreBadge score={p.score} />
                      </td>
                      <td className="pr-3">
                        <SaveButton saved={ctx.saved.includes(p.id)} onToggle={() => ctx.toggleSave(p.id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* mobile cards */}
          <div className="space-y-3 md:hidden">
            {view.map((p) => (
              <div key={p.id} onClick={() => ctx.open(p.id)} className="card cursor-pointer p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium">{p.address}</div>
                    <div className="text-xs text-ink-3">
                      {p.area}, {p.city} · {fmtDate(p.issuedDate)}
                    </div>
                  </div>
                  <SaveButton saved={ctx.saved.includes(p.id)} onToggle={() => ctx.toggleSave(p.id)} />
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-ink-2">{p.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <Chip>{p.category}</Chip>
                  <ScoreBadge score={p.score} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between text-sm text-ink-3">
            <span>
              Page {page + 1} of {pages}
            </span>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(page - 1)} className="flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 disabled:opacity-40">
                <ChevronLeft size={15} /> Prev
              </button>
              <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="flex items-center gap-1 rounded-lg border border-line bg-panel px-3 py-1.5 disabled:opacity-40">
                Next <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-3">{label}</span>
      {children}
    </label>
  )
}

function Th({ k, sort, onSort, children, right, className = '' }: { k: SortKey; sort: { key: SortKey; dir: 1 | -1 }; onSort: (k: SortKey) => void; children: React.ReactNode; right?: boolean; className?: string }) {
  const active = sort.key === k
  return (
    <th className={`px-3 py-3 whitespace-nowrap first:pl-4 ${right ? 'text-right' : ''} ${className}`} aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => onSort(k)} className={`relative uppercase transition hover:text-ink ${active ? 'text-ink' : ''}`}>
        {children}
        {active && <span className="absolute top-1/2 left-full ml-1 -translate-y-1/2">{sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />}</span>}
      </button>
    </th>
  )
}
