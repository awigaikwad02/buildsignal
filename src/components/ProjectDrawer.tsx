import { useEffect, useRef } from 'react'
import { Building, Calendar, CircleDollarSign, ExternalLink, FileText, Info, Layers, MapPin, ShieldCheck, Sparkles, UserX, X } from 'lucide-react'
import type { AppCtx } from '../App'
import { fmtDate } from '../lib/hooks'
import type { ScoredPermit } from '../lib/types'
import { Chip, SaveButton, ScoreBadge, ScoreBar, ScoreRing } from './ui'

const RELEVANCE: Record<string, string> = {
  'HVAC & Mechanical': 'HVAC equipment makers, mechanical contractors and service / maintenance providers',
  'Fire & Life Safety': 'Fire alarm, sprinkler and life-safety system suppliers and inspectors',
  'Electrical & Power': 'Electrical distributors, switchgear, generator and EV-charging vendors',
  'Vertical Transport': 'Elevator OEMs, modernization and maintenance contractors',
  'Controls & Security': 'Building automation (BMS), access control and low-voltage integrators',
  'Energy & Solar': 'Solar, storage, lighting-retrofit and energy-efficiency providers',
  'Plumbing & Water': 'Plumbing fixture, water-heating and pipe-system suppliers',
}

const CATEGORY_RELEVANCE: Record<string, string> = {
  'New Construction': 'New buildings need complete building-system packages, and this is the earliest point to be specified.',
  'Renovation & Alteration': 'Interior and system upgrades often trigger replacement of HVAC, lighting, fire and controls equipment.',
  'Elevator & Vertical Transport': 'Direct demand for vertical-transport equipment, installation and maintenance contracts.',
  'Mechanical / HVAC': 'Direct mechanical scope: equipment supply, controls integration and service agreements.',
  'Fire Protection': 'Direct life-safety scope: sprinklers, alarms, monitoring and inspection.',
  'Solar & Energy': 'Energy projects can pull through storage, metering and electrical upgrades.',
}

export default function ProjectDrawer({ p, ctx, onClose }: { p: ScoredPermit; ctx: AppCtx; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null)

  // Move keyboard focus into the panel, keep Tab inside it, and hand focus back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>('a[href], button')]
      const [first, last] = [items[0], items[items.length - 1]]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', trap)
    return () => {
      window.removeEventListener('keydown', trap)
      before?.focus()
    }
  }, [])

  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', on)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const maps = p.lat && p.lng ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : null

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Permit at ${p.address}`}>
      <div className="fade absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside ref={panel} tabIndex={-1} className="slidein absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col border-l border-line bg-bg shadow-2xl outline-none">
        <header className="flex items-start justify-between gap-4 border-b border-line bg-panel px-4 py-5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
              <span className="font-mono">Permit #{p.permitNumber}</span>
              <span>·</span>
              <span>{p.city}</span>
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{p.address}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <Chip>{p.category}</Chip>
              <Chip>
                <MapPin size={12} /> {p.area}
                {p.neighborhood ? ` · ${p.neighborhood}` : ''}
              </Chip>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <SaveButton saved={ctx.saved.includes(p.id)} onToggle={() => ctx.toggleSave(p.id)} label />
            <button onClick={onClose} className="rounded-lg p-2 text-ink-3 hover:bg-panel-2 hover:text-ink" aria-label="Close">
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6">
          {/* score */}
          <section className="card p-5">
            <div className="flex items-center gap-5">
              <ScoreRing value={p.score.total} />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">Opportunity score</h3>
                  <ScoreBadge score={p.score} />
                </div>
                <p className="mt-1 text-sm text-ink-2">
                  Rule-based estimate of how relevant this permit could be to building-system suppliers.
                </p>
              </div>
            </div>
            <div className="mt-5 space-y-4">
              {p.score.factors.map((f) => (
                <div key={f.key}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-ink-2">{f.label}</span>
                    <span className="font-medium text-ink tabular-nums">
                      {f.points}
                      <span className="text-ink-3">/{f.max}</span>
                    </span>
                  </div>
                  <ScoreBar value={f.points} max={f.max} />
                  <ul className="mt-1.5 space-y-0.5 text-xs text-ink-3">
                    {f.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-2 rounded-lg bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              <Info size={15} className="mt-px shrink-0" />
              Scores indicate potential relevance only. They are not verified sales opportunities, budgets or buying intent.
            </div>
          </section>

          {/* description */}
          <section className="card p-5">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <FileText size={16} className="text-accent" /> Work description
            </h3>
            <p className="text-sm leading-relaxed text-ink-2">{p.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              <Info2 icon={<Calendar size={14} />} label="Issued" value={fmtDate(p.issuedDate)} />
              {p.appliedDate && <Info2 icon={<Calendar size={14} />} label={p.city === 'Chicago' ? 'Application started' : 'Approved'} value={fmtDate(p.appliedDate)} />}
              <Info2 icon={<ShieldCheck size={14} />} label="Status" value={p.status} />
              <Info2 icon={<CircleDollarSign size={14} />} label="Reported cost" value={p.reportedCost ? `$${p.reportedCost.toLocaleString()}` : 'Not reported'} />
              <Info2 icon={<Layers size={14} />} label="Source permit type" value={p.rawType} />
              {p.floors && <Info2 icon={<Building size={14} />} label="Work on floors" value={p.floors.replace('Floor Number(s) ', '')} />}
            </dl>
          </section>

          {/* relevance */}
          <section className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={16} className="text-accent" /> Potential commercial relevance
            </h3>
            {CATEGORY_RELEVANCE[p.category] && <p className="mb-3 text-sm text-ink-2">{CATEGORY_RELEVANCE[p.category]}</p>}
            {p.score.systems.length ? (
              <ul className="space-y-2">
                {p.score.systems.map((s) => (
                  <li key={s} className="flex gap-3 rounded-lg border border-line bg-panel-2/60 p-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <span className="font-medium">{s}</span>
                      <span className="block text-xs text-ink-3">Relevant to: {RELEVANCE[s]}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-3">No specific building-system keywords were detected in the permit description.</p>
            )}
          </section>

          {/* companies */}
          <section className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Building size={16} className="text-accent" /> Companies on the permit record
            </h3>
            {p.companies.length ? (
              <ul className="divide-y divide-line">
                {p.companies.map((c) => (
                  <li key={c.name + c.role} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="shrink-0 text-xs text-ink-3">{c.role}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-3">No business names are listed on this record.</p>
            )}
            {p.contactsWithheld > 0 && (
              <p className="mt-3 flex items-center gap-2 text-xs text-ink-3">
                <UserX size={13} /> {p.contactsWithheld} contact{p.contactsWithheld > 1 ? 's' : ''} appearing to be private individuals withheld.
              </p>
            )}
            <p className="mt-3 text-xs text-ink-3">Names come directly from the public permit record. No contact details are inferred or enriched.</p>
          </section>

          {/* sources */}
          <section className="card p-5">
            <h3 className="mb-3 text-sm font-semibold">Sources</h3>
            <div className="flex flex-wrap gap-2">
              <SourceLink href={p.sourceUrl}>Official record (JSON)</SourceLink>
              <SourceLink href={p.datasetUrl}>{p.city === 'Chicago' ? 'Chicago Building Permits dataset' : 'NYC DOB NOW Approved Permits dataset'}</SourceLink>
              {maps && <SourceLink href={maps}>View location on map</SourceLink>}
            </div>
          </section>
        </div>
      </aside>
    </div>
  )
}

function Info2({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs text-ink-3">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-2 transition hover:border-accent hover:text-accent">
      {children} <ExternalLink size={12} />
    </a>
  )
}

