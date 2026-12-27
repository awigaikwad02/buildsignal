import { Database, ExternalLink, Filter, Gauge, ShieldCheck, Workflow } from 'lucide-react'
import { meta, permits, referenceDate } from '../lib/data'
import { fmtDate } from '../lib/hooks'
import { CATEGORY_WEIGHTS, SYSTEM_KEYWORDS } from '../lib/scoring'
import { PageHeader } from '../components/ui'

const STEPS = [
  { icon: Database, title: 'Extract', text: 'Recent permits pulled from the Chicago and NYC Socrata open-data APIs (no API key).' },
  { icon: Filter, title: 'Normalize', text: 'A Python script maps 20+ source permit types to 12 categories, cleans addresses and community areas.' },
  { icon: ShieldCheck, title: 'Protect', text: 'Only business / institutional names are kept. Names that look like private individuals are dropped.' },
  { icon: Gauge, title: 'Score', text: 'A documented JavaScript function scores every record in the browser at load time.' },
]

export default function Method() {
  return (
    <>
      <PageHeader eyebrow="Methodology" title="Data sources & scoring" />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-1 font-semibold">About the data</h2>
          <p className="text-sm leading-relaxed text-ink-2">
            BuildSignal uses <strong className="text-ink">{permits.length} real building-permit records</strong> issued up to {fmtDate(referenceDate)}, extracted
            on {meta.extractedOn} from official municipal open-data portals and bundled as a static JSON file. It is a point-in-time snapshot for
            demonstration, not a live feed and not a complete view of construction activity in either city.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {meta.sources.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="group rounded-xl border border-line bg-panel-2/50 p-4 transition hover:border-accent/50">
                <div className="text-xs text-ink-3">{s.city}</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-medium group-hover:text-accent">
                  {s.name} <ExternalLink size={13} />
                </div>
              </a>
            ))}
          </div>

          <h3 className="mt-8 mb-4 flex items-center gap-2 font-semibold">
            <Workflow size={17} className="text-accent" /> Pipeline
          </h3>
          <ol className="grid gap-3 sm:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-xl border border-line p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent/10 text-accent">
                    <s.icon size={15} />
                  </span>
                  <span className="text-xs text-ink-3">Step {i + 1}</span>
                </div>
                <div className="text-sm font-medium">{s.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-ink-3">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="card p-6">
          <h2 className="mb-3 font-semibold">Important limitations</h2>
          <ul className="list-disc space-y-3 pl-4 text-sm leading-relaxed text-ink-2 marker:text-accent">
            <li>Scores indicate <strong className="text-ink">potential relevance</strong>, not verified sales opportunities, budgets or buying intent.</li>
            <li>
              <strong className="text-ink">The two city samples differ.</strong> Chicago covers Oct 2–15 and only jobs with a reported cost above $50K. New York covers
              one day, Oct 15, and leaves out demolition, fencing and scaffolding. Compare patterns within a city, not totals between them.
            </li>
            <li>Reported job costs are self-declared by applicants and are often estimates.</li>
            <li>Keyword matching is simple and can miss or misread context.</li>
            <li>Company names are shown exactly as filed; no contact details are inferred, scraped or enriched.</li>
            <li>Recency is measured against the newest record in the snapshot ({fmtDate(referenceDate)}), so scores stay stable over time.</li>
          </ul>
        </section>
      </div>

      <section className="card mt-4 p-6">
        <h2 className="font-semibold">Opportunity score, 0 to 100</h2>
        <p className="mt-1 text-sm text-ink-3">
          Four additive factors. Tiers: <strong className="text-ink">High ≥ 60</strong> · Medium 35–59 · Low &lt; 35. Source: <code className="font-mono text-xs">src/lib/scoring.ts</code>
        </p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Rule title="1 · Category relevance" max={30}>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {Object.entries(CATEGORY_WEIGHTS).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 rounded-md px-2 py-1 text-xs odd:bg-panel-2">
                  <span className="text-ink-2">{k}</span>
                  <span className="font-medium tabular-nums">{v}</span>
                </div>
              ))}
            </div>
          </Rule>
          <Rule title="2 · Building-system signals" max={35}>
            <p className="mb-2 text-xs text-ink-3">+7 for each system family detected in the work description (max 5 families).</p>
            <div className="space-y-1">
              {SYSTEM_KEYWORDS.map((s) => (
                <div key={s.system} className="rounded-md px-2 py-1 text-xs odd:bg-panel-2">
                  <span className="font-medium text-ink-2">{s.system}</span>
                  <span className="block truncate font-mono text-[10px] text-ink-3">{s.patterns.source.replace(/\\b|\(|\)/g, '').replace(/\|/g, ' · ')}</span>
                </div>
              ))}
            </div>
          </Rule>
          <Rule title="3 · Project scale" max={20}>
            <ul className="space-y-1 text-xs text-ink-2">
              <li>+8 if the description signals commercial or multi-unit use (office, retail, school, hospital, apartments, “N-story”…)</li>
              <li>+ reported cost: ≥ $5M → 12 · ≥ $1M → 10 · ≥ $250K → 7 · ≥ $100K → 5 · ≥ $25K → 2</li>
            </ul>
          </Rule>
          <Rule title="4 · Recency" max={15}>
            <ul className="space-y-1 text-xs text-ink-2">
              <li>Days before the newest record: ≤ 2 → 15 · ≤ 7 → 11 · ≤ 14 → 7 · ≤ 30 → 4 · older → 1</li>
            </ul>
          </Rule>
        </div>
      </section>
    </>
  )
}

function Rule({ title, max, children }: { title: string; max: number; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-line p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">0–{max}</span>
      </div>
      {children}
    </div>
  )
}
