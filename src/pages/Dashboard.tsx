import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { ArrowRight, Building2, CircleDollarSign, FileStack, Gauge, Target } from 'lucide-react'
import type { AppCtx } from '../App'
import { companies, companyKey, permits, referenceDate } from '../lib/data'
import { fmtDate, pageUrl } from '../lib/hooks'
import { SYSTEM_KEYWORDS, formatUsd } from '../lib/scoring'
import type { ScoredPermit } from '../lib/types'
import { CITY_COLOR, ChartCard, Legend, TipBox, axis } from '../components/charts'
import { Chip, PageHeader, ScoreBadge } from '../components/ui'

type CityFilter = 'All' | 'Chicago' | 'New York'

export default function Dashboard({ ctx }: { ctx: AppCtx }) {
  const [city, setCity] = useState<CityFilter>('All')
  const [geoCity, setGeoCity] = useState<'Chicago' | 'New York'>('Chicago')
  const rows = useMemo(() => (city === 'All' ? permits : permits.filter((p) => p.city === city)), [city])

  const kpis = useMemo(() => {
    const value = rows.reduce((s, p) => s + (p.reportedCost ?? 0), 0)
    const high = rows.filter((p) => p.score.tier === 'High').length
    const cos = new Set(rows.flatMap((p) => p.companies.map((c) => companyKey(c.name)))).size
    const avg = Math.round(rows.reduce((s, p) => s + p.score.total, 0) / Math.max(1, rows.length))
    return { value, high, cos, avg }
  }, [rows])

  const byArea = useMemo(() => {
    const m = new Map<string, { area: string; city: string; count: number; value: number }>()
    for (const p of rows) {
      const k = `${p.city}|${p.area}`
      const e = m.get(k) ?? { area: p.area, city: p.city, count: 0, value: 0 }
      e.count++
      e.value += p.reportedCost ?? 0
      m.set(k, e)
    }
    return [...m.values()].sort((a, b) => b.count - a.count).slice(0, 10)
  }, [rows])

  const byCategory = useMemo(() => {
    const m = new Map<string, { category: string; count: number; score: number }>()
    for (const p of rows) {
      const e = m.get(p.category) ?? { category: p.category, count: 0, score: 0 }
      e.count++
      e.score += p.score.total
      m.set(p.category, e)
    }
    return [...m.values()].map((e) => ({ ...e, avg: Math.round(e.score / e.count) })).sort((a, b) => b.count - a.count)
  }, [rows])

  const daily = useMemo(() => {
    const m = new Map<string, { date: string; Chicago: number; 'New York': number }>()
    for (const p of rows) {
      const e = m.get(p.issuedDate) ?? { date: p.issuedDate, Chicago: 0, 'New York': 0 }
      e[p.city]++
      m.set(p.issuedDate, e)
    }
    return [...m.values()].sort((a, b) => a.date.localeCompare(b.date))
  }, [rows])

  const scoreDist = useMemo(() => {
    const buckets = Array.from({ length: 10 }, (_, i) => ({ range: `${i * 10}–${i * 10 + 9}`, lo: i * 10, count: 0 }))
    for (const p of rows) buckets[Math.min(9, Math.floor(p.score.total / 10))].count++
    return buckets
  }, [rows])

  const systems = useMemo(
    () =>
      SYSTEM_KEYWORDS.map((s) => ({ system: s.system, count: rows.filter((p) => p.score.systems.includes(s.system)).length })).sort(
        (a, b) => b.count - a.count,
      ),
    [rows],
  )

  const top = useMemo(() => [...rows].sort((a, b) => b.score.total - a.score.total).slice(0, 7), [rows])
  const recent = useMemo(() => [...rows].sort((a, b) => b.issuedDate.localeCompare(a.issuedDate) || b.score.total - a.score.total).slice(0, 6), [rows])
  const geo = useMemo(() => permits.filter((p) => p.city === geoCity && p.lat && p.lng).map((p) => ({ ...p, x: p.lng, y: p.lat, z: p.score.total })), [geoCity])
  const showCityLegend = city === 'All'

  return (
    <>
      <PageHeader eyebrow="Executive overview" title="Construction activity at a glance">
        <div className="flex rounded-lg border border-line bg-panel p-1 text-sm" role="tablist" aria-label="City filter">
          {(['All', 'Chicago', 'New York'] as CityFilter[]).map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={city === c}
              onClick={() => setCity(c)}
              className={`rounded-md px-3.5 py-1.5 font-medium transition ${city === c ? 'bg-accent text-white shadow-sm dark:text-slate-950' : 'text-ink-2 hover:text-ink'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <Kpi icon={<FileStack size={17} />} label="Permit records" value={rows.length.toLocaleString()} sub={`Snapshot to ${fmtDate(referenceDate)}`} />
        <Kpi icon={<CircleDollarSign size={17} />} label="Reported job value" value={formatUsd(kpis.value)} sub="Sum of reported costs" />
        <Kpi icon={<Target size={17} />} label="High-relevance" value={kpis.high.toString()} sub={`${Math.round((kpis.high / Math.max(1, rows.length)) * 100)}% of records score ≥ 60`} />
        <Kpi icon={<Building2 size={17} />} label="Companies named" value={kpis.cos.toString()} sub={city === 'All' ? 'Unique businesses on records' : `of ${companies.length} in full directory`} />
        <Kpi icon={<Gauge size={17} />} label="Avg. opportunity score" value={kpis.avg.toString()} sub="Potential relevance, 0–100" className="col-span-2 lg:col-span-1" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard
          className="xl:col-span-2"
          title="Activity by area"
          subtitle="Top 10 community areas / boroughs by permit count"
          right={showCityLegend && <Legend items={[{ label: 'Chicago', color: CITY_COLOR.Chicago }, { label: 'New York', color: CITY_COLOR['New York'] }]} />}
        >
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={byArea} margin={{ left: -18, right: 4, top: 4 }} barCategoryGap="24%">
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="area" {...axis} interval={0} angle={-30} textAnchor="end" height={64} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--panel-2)' }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <TipBox
                        title={`${payload[0].payload.area}, ${payload[0].payload.city}`}
                        rows={[
                          { label: 'Permits', value: payload[0].payload.count, color: CITY_COLOR[payload[0].payload.city] },
                          { label: 'Reported value', value: formatUsd(payload[0].payload.value) },
                        ]}
                      />
                    ) : null
                  }
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={38}>
                  {byArea.map((d) => (
                    <Cell key={d.city + d.area} fill={CITY_COLOR[d.city]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Building-system demand" subtitle="Permits whose description mentions each system family">
          <div className="space-y-3">
            {systems.map((s) => (
              <div key={s.system}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-ink-2">{s.system}</span>
                  <span className="font-mono text-ink tabular-nums">{s.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-panel-2">
                  <div
                    className="h-full rounded-full bg-[var(--bar)] transition-[width] duration-700"
                    style={{ width: `${(s.count / Math.max(1, systems[0].count)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard title="Construction categories" subtitle="Permit count · hover for average score">
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={byCategory} layout="vertical" margin={{ left: 0, right: 16 }} barCategoryGap="22%">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="category" {...axis} width={150} />
                <Tooltip
                  cursor={{ fill: 'var(--panel-2)' }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <TipBox
                        title={payload[0].payload.category}
                        rows={[
                          { label: 'Permits', value: payload[0].payload.count },
                          { label: 'Avg. score', value: payload[0].payload.avg },
                        ]}
                      />
                    ) : null
                  }
                />
                <Bar dataKey="count" fill="var(--bar)" radius={[0, 4, 4, 0]} maxBarSize={16} label={{ position: 'right', fill: 'var(--ink-2)', fontSize: 11 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Recent activity"
          subtitle={city === 'Chicago' ? 'Permits issued per day' : 'Permits issued per day. The New York sample covers Oct 15 only.'}
          right={showCityLegend && <Legend items={[{ label: 'Chicago', color: CITY_COLOR.Chicago }, { label: 'New York', color: CITY_COLOR['New York'] }]} />}
        >
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={daily} margin={{ left: -22, right: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="date" {...axis} tickFormatter={(d: string) => d.slice(5).replace('-', '/')} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--panel-2)' }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <TipBox
                        title={fmtDate(String(label))}
                        rows={payload.filter((x) => Number(x.value) > 0).map((x) => ({ label: String(x.dataKey), value: Number(x.value), color: CITY_COLOR[String(x.dataKey)] }))}
                      />
                    ) : null
                  }
                />
                {city !== 'New York' && <Bar dataKey="Chicago" stackId="a" fill={CITY_COLOR.Chicago} stroke="var(--panel)" strokeWidth={1} maxBarSize={28} />}
                {city !== 'Chicago' && <Bar dataKey="New York" stackId="a" fill={CITY_COLOR['New York']} stroke="var(--panel)" strokeWidth={1} radius={[4, 4, 0, 0]} maxBarSize={28} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Opportunity score distribution" subtitle="Records per 10-point band">
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={scoreDist} margin={{ left: -22, right: 4 }} barCategoryGap="12%">
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="lo" {...axis} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--panel-2)' }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? <TipBox title={`Score ${payload[0].payload.range}`} rows={[{ label: 'Permits', value: payload[0].payload.count }]} /> : null
                  }
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {scoreDist.map((d) => (
                    <Cell key={d.lo} fill="var(--bar)" fillOpacity={0.25 + (d.lo / 90) * 0.75} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <ChartCard
          className="xl:col-span-3"
          title="Top opportunities"
          subtitle="Highest potential relevance to building-system suppliers"
          right={
            <a href={pageUrl('explorer')} className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Explorer <ArrowRight size={13} />
            </a>
          }
        >
          <ul className="-mx-2 divide-y divide-line">
            {top.map((p, i) => (
              <ProjectRow key={p.id} p={p} rank={i + 1} onClick={() => ctx.open(p.id)} />
            ))}
          </ul>
        </ChartCard>

        <ChartCard
          className="flex flex-col xl:col-span-2"
          title="Permit geography"
          subtitle="Each dot is a permit · size = score · click to open"
          right={
            <div className="flex shrink-0 rounded-md border border-line p-0.5 text-xs">
              {(['Chicago', 'New York'] as const).map((c) => (
                <button key={c} onClick={() => setGeoCity(c)} className={`rounded px-2 py-1 font-medium whitespace-nowrap ${geoCity === c ? 'bg-panel-2 text-ink' : 'text-ink-3'}`}>
                  {c}
                </button>
              ))}
            </div>
          }
        >
          <div className="min-h-[340px] flex-1 rounded-xl bg-panel-2/60">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 12, right: 12, bottom: 12, left: 12 }}>
                <XAxis type="number" dataKey="x" domain={['dataMin', 'dataMax']} hide />
                <YAxis type="number" dataKey="y" domain={['dataMin', 'dataMax']} hide />
                <ZAxis type="number" dataKey="z" range={[30, 260]} />
                <Tooltip
                  cursor={false}
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as ScoredPermit | undefined
                    return active && p ? (
                      <TipBox title={p.address} rows={[{ label: p.area, value: '' }, { label: p.category, value: '' }, { label: 'Score', value: p.score.total }]} />
                    ) : null
                  }}
                />
                <Scatter data={geo} fill={CITY_COLOR[geoCity]} fillOpacity={0.6} stroke="var(--panel)" strokeWidth={1.5} onClick={(d) => ctx.open((d as unknown as ScoredPermit).id)} className="cursor-pointer" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard className="mt-4" title="Latest permits" subtitle="Most recently issued records in the snapshot">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {recent.map((p) => (
            <button key={p.id} onClick={() => ctx.open(p.id)} className="group rounded-xl border border-line bg-panel-2/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/50">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-medium group-hover:text-accent">{p.address}</div>
                  <div className="text-xs text-ink-3">
                    {p.area}, {p.city} · {fmtDate(p.issuedDate)}
                  </div>
                </div>
                <ScoreBadge score={p.score} compact />
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-2">{p.description}</p>
              <Chip className="mt-3">{p.category}</Chip>
            </button>
          ))}
        </div>
      </ChartCard>

      <p className="mt-6 text-center text-xs text-ink-3">
        Scores indicate <em>potential relevance</em> based on documented rules — they are not verified sales opportunities.{' '}
        <a href={pageUrl('method')} className="text-accent hover:underline">How scoring works →</a>
      </p>
    </>
  )
}

function Kpi({ icon, label, value, sub, className = '' }: { icon: React.ReactNode; label: string; value: string; sub: string; className?: string }) {
  return (
    <div className={`card relative overflow-hidden p-4 sm:p-5 ${className}`}>
      <div className="flex items-center gap-2 text-xs font-medium text-ink-3">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent/10 text-accent">{icon}</span>
        {label}
      </div>
      <div className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-[28px]">{value}</div>
      <div className="mt-1 text-xs text-ink-3">{sub}</div>
    </div>
  )
}

export function ProjectRow({ p, rank, onClick }: { p: ScoredPermit; rank?: number; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-panel-2">
        {rank && <span className="w-5 font-mono text-xs text-ink-3">{String(rank).padStart(2, '0')}</span>}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium group-hover:text-accent">{p.address}</div>
          <div className="truncate text-xs text-ink-3">
            {p.category} · {p.area}, {p.city}
            {p.reportedCost ? ` · ${formatUsd(p.reportedCost)}` : ''}
          </div>
        </div>
        <div className="hidden w-28 sm:block">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-gradient-to-r from-accent-2 to-accent" style={{ width: `${p.score.total}%` }} />
          </div>
        </div>
        <ScoreBadge score={p.score} compact />
      </button>
    </li>
  )
}
