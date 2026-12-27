import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  BarStack,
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
import { BarList, CITY_COLOR, ChartCard, Legend, TipBox, axis } from '../components/charts'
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
        <Kpi icon={<FileStack size={16} />} label="Permit records" value={rows.length.toLocaleString()} sub={`To ${fmtDate(referenceDate)}`} />
        <Kpi icon={<CircleDollarSign size={16} />} label="Reported value" value={formatUsd(kpis.value)} sub="Sum of job costs" />
        <Kpi icon={<Target size={16} />} label="High relevance" value={kpis.high.toString()} sub={`${Math.round((kpis.high / Math.max(1, rows.length)) * 100)}% score 60 or more`} />
        <Kpi icon={<Building2 size={16} />} label="Companies" value={kpis.cos.toString()} sub={city === 'All' ? 'Named on permits' : `Of ${companies.length} in directory`} />
        <Kpi icon={<Gauge size={16} />} label="Average score" value={kpis.avg.toString()} sub="Out of 100" className="col-span-2 lg:col-span-1" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Activity by area"
          subtitle="Top 10 community areas and boroughs by permit count"
          right={showCityLegend && <CityLegend />}
        >
          <BarList
            rows={byArea.map((d) => ({
              label: d.area,
              count: d.count,
              color: CITY_COLOR[d.city],
              tip: (
                <TipBox
                  title={`${d.area}, ${d.city}`}
                  rows={[
                    { label: 'Permits', value: d.count, color: CITY_COLOR[d.city] },
                    { label: 'Reported value', value: formatUsd(d.value) },
                  ]}
                />
              ),
            }))}
          />
        </ChartCard>

        <ChartCard title="Building-system demand" subtitle="Permits that mention each system">
          <BarList rows={systems.map((x) => ({ label: x.system, count: x.count }))} />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-11">
        <ChartCard className="lg:col-span-4" title="Construction categories" subtitle="Permits by type of work">
          <BarList
            rows={byCategory.map((d) => ({
              label: d.category,
              count: d.count,
              tip: (
                <TipBox
                  title={d.category}
                  rows={[
                    { label: 'Permits', value: d.count },
                    { label: 'Avg. score', value: d.avg },
                  ]}
                />
              ),
            }))}
          />
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Recent activity"
          subtitle={city === 'Chicago' ? 'Permits issued per day' : 'Permits per day. New York is Oct 15 only.'}
          right={showCityLegend && <CityLegend />}
        >
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={daily} margin={{ left: -22, right: 4, bottom: -8 }}>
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
                <BarStack stackId="a" radius={[4, 4, 0, 0]}>
                  {city !== 'New York' && <Bar dataKey="Chicago" fill={CITY_COLOR.Chicago} maxBarSize={28} isAnimationActive={false} />}
                  {city !== 'Chicago' && <Bar dataKey="New York" fill={CITY_COLOR['New York']} maxBarSize={28} isAnimationActive={false} />}
                </BarStack>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard className="lg:col-span-3" title="Score distribution" subtitle="Records per 10-point band">
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={scoreDist} margin={{ left: -22, right: 4, bottom: -8 }} barCategoryGap="12%">
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="lo" {...axis} interval={1} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'var(--panel-2)' }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? <TipBox title={`Score ${payload[0].payload.range}`} rows={[{ label: 'Permits', value: payload[0].payload.count }]} /> : null
                  }
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {scoreDist.map((d) => (
                    <Cell key={d.lo} fill={`color-mix(in oklab, var(--bar) ${Math.round(40 + (d.lo / 90) * 60)}%, var(--panel))`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3"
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
          className="lg:col-span-2"
          title="Permit geography"
          subtitle="Bigger dots score higher. Click one to open it."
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
                <ZAxis type="number" dataKey="z" range={[16, 110]} />
                <Tooltip
                  cursor={false}
                  content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as ScoredPermit | undefined
                    return active && p ? (
                      <TipBox title={p.address} rows={[{ label: p.area, value: '' }, { label: p.category, value: '' }, { label: 'Score', value: p.score.total }]} />
                    ) : null
                  }}
                />
                <Scatter data={geo} fill={CITY_COLOR[geoCity]} fillOpacity={0.75} stroke="var(--panel-2)" strokeWidth={1} isAnimationActive={false} onClick={(d) => ctx.open((d as unknown as ScoredPermit).id)} className="cursor-pointer" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard className="mt-4" title="Latest permits" subtitle="Most recently issued records in the snapshot">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((p) => (
            <button
              key={p.id}
              onClick={() => ctx.open(p.id)}
              className="group flex h-full flex-col rounded-xl border border-line bg-panel-2/50 p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/50"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-sm font-medium group-hover:text-accent">{p.address}</span>
                <ScoreBadge score={p.score} compact />
              </span>
              <span className="mt-1 text-xs text-ink-3">
                {p.area}, {p.city} · {fmtDate(p.issuedDate)}
              </span>
              <span className="mt-2.5 mb-3 line-clamp-2 text-xs leading-relaxed text-ink-2">{p.description}</span>
              <Chip className="mt-auto self-start">{p.category}</Chip>
            </button>
          ))}
        </div>
      </ChartCard>

      <p className="mt-6 text-center text-xs text-ink-3">
        Scores indicate <em>potential relevance</em> based on documented rules. They are not verified sales opportunities.{' '}
        <a href={pageUrl('method')} className="text-accent hover:underline">How scoring works →</a>
      </p>
    </>
  )
}

function CityLegend() {
  return <Legend items={[{ label: 'Chicago', color: CITY_COLOR.Chicago }, { label: 'New York', color: CITY_COLOR['New York'] }]} />
}

function Kpi({ icon, label, value, sub, className = '' }: { icon: React.ReactNode; label: string; value: string; sub: string; className?: string }) {
  return (
    <div className={`card p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs font-medium whitespace-nowrap text-ink-2">
        {label}
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">{icon}</span>
      </div>
      <div className="mt-2.5 text-[28px] leading-none font-semibold tracking-tight tabular-nums">{value}</div>
      <div className="mt-2 text-xs text-ink-3">{sub}</div>
    </div>
  )
}

function ProjectRow({ p, rank, onClick }: { p: ScoredPermit; rank: number; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-panel-2">
        <span className="w-4 shrink-0 text-xs text-ink-3 tabular-nums">{rank}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium group-hover:text-accent">{p.address}</span>
          <span className="block text-xs text-ink-3 sm:truncate">
            {p.category} · {p.area}, {p.city}
          </span>
        </span>
        <span className="shrink-0 text-xs text-ink-2 tabular-nums">{p.reportedCost ? formatUsd(p.reportedCost) : ''}</span>
        <ScoreBadge score={p.score} compact />
      </button>
    </li>
  )
}
