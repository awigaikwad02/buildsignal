/**
 * BuildSignal opportunity score (0–100)
 * -------------------------------------
 * A transparent, rule-based heuristic estimating how *relevant* a permit may be
 * to a company selling building systems (HVAC, controls, fire & life safety,
 * electrical, vertical transport, energy). It is NOT a verified sales signal.
 *
 *   Category relevance   0–30  how often this permit type involves building systems
 *   Building systems     0–35  system keywords found in the work description (7 pts each)
 *   Project scale        0–20  commercial / multi-unit keywords + reported job cost
 *   Recency              0–15  days between issue date and the dataset's latest date
 *
 * Tiers: High ≥ 60 · Medium 35–59 · Low < 35
 */
import type { Permit, Score, ScoreFactor } from './types'

export const CATEGORY_WEIGHTS: Record<string, number> = {
  'New Construction': 30,
  'Mechanical / HVAC': 28,
  'Fire Protection': 26,
  'Elevator & Vertical Transport': 24,
  'Solar & Energy': 22,
  'Renovation & Alteration': 18,
  'Plumbing': 14,
  'Structural': 12,
  'Roofing & Envelope': 8,
  'Foundation & Site Work': 8,
  'Minor Repair (Express)': 5,
  'Demolition': 4,
}

/** Building-system families and the description keywords that signal them. */
export const SYSTEM_KEYWORDS: { system: string; patterns: RegExp }[] = [
  { system: 'HVAC & Mechanical', patterns: /\b(hvac|mechanical|air[- ]?condition\w*|rtu|rooftop unit|ductwork|ventilat\w*|exhaust|furnace|boiler|chiller|heat pump|cooling tower)\b/i },
  { system: 'Fire & Life Safety', patterns: /\b(sprinkler\w*|fire alarm|fire suppression|standpipe|smoke|fire pump|life safety)\b/i },
  { system: 'Electrical & Power', patterns: /\b(electrical|electric service|wiring|switchgear|generator|transformer|panel\w*|ev charg\w*)\b/i },
  { system: 'Vertical Transport', patterns: /\b(elevator\w*|escalator\w*|lift|dumbwaiter)\b/i },
  { system: 'Controls & Security', patterns: /\b(controls?|bms|building automation|access control|security|cctv|low[- ]voltage|data cabling)\b/i },
  { system: 'Energy & Solar', patterns: /\b(solar|photovoltaic|pv|battery|energy storage|led lighting|lighting)\b/i },
  { system: 'Plumbing & Water', patterns: /\b(plumbing|domestic water|water heater|gas piping|drainage)\b/i },
]

const SCALE_KEYWORDS = /\b(commercial|office|retail|restaurant|hospital|clinic|medical|school|university|warehouse|industrial|hotel|mixed[- ]use|apartment\w*|dwelling units|condominium|multi[- ]?family|laboratory|data center|\d+[- ]stor(y|ies)|high[- ]rise)\b/i

const DAY = 86_400_000

export function scorePermit(p: Permit, referenceDate: string): Score {
  const factors: ScoreFactor[] = []
  const desc = p.description

  // 1 — category relevance
  const cat = CATEGORY_WEIGHTS[p.category] ?? 10
  factors.push({
    key: 'category',
    label: 'Category relevance',
    points: cat,
    max: 30,
    reasons: [`${p.category} permits are weighted ${cat}/30 for building-system involvement`],
  })

  // 2 — building systems mentioned in the description
  const systems = SYSTEM_KEYWORDS.filter((s) => s.patterns.test(desc)).map((s) => s.system)
  const sys = Math.min(35, systems.length * 7)
  factors.push({
    key: 'systems',
    label: 'Building-system signals',
    points: sys,
    max: 35,
    reasons: systems.length
      ? [`Description mentions ${systems.join(', ')}`]
      : ['No building-system keywords found in the description'],
  })

  // 3 — project scale
  let scale = 0
  const scaleReasons: string[] = []
  const kw = desc.match(SCALE_KEYWORDS)
  if (kw) {
    scale += 8
    scaleReasons.push(`Commercial / multi-unit signal: “${kw[0].toLowerCase()}”`)
  }
  const cost = p.reportedCost ?? 0
  const costPts = cost >= 5_000_000 ? 12 : cost >= 1_000_000 ? 10 : cost >= 250_000 ? 7 : cost >= 100_000 ? 5 : cost >= 25_000 ? 2 : 0
  if (costPts) scaleReasons.push(`Reported job cost ${formatUsd(cost)} (+${costPts})`)
  else scaleReasons.push(cost ? `Small reported job cost (${formatUsd(cost)})` : 'No job cost reported')
  scale = Math.min(20, scale + costPts)
  factors.push({ key: 'scale', label: 'Project scale', points: scale, max: 20, reasons: scaleReasons })

  // 4 — recency relative to the newest record in the dataset snapshot
  const days = Math.max(0, Math.round((Date.parse(referenceDate) - Date.parse(p.issuedDate)) / DAY))
  const rec = days <= 2 ? 15 : days <= 7 ? 11 : days <= 14 ? 7 : days <= 30 ? 4 : 1
  factors.push({
    key: 'recency',
    label: 'Recency',
    points: rec,
    max: 15,
    reasons: [days === 0 ? 'Issued on the latest date in the snapshot' : `Issued ${days} day${days === 1 ? '' : 's'} before the latest record`],
  })

  const total = factors.reduce((a, f) => a + f.points, 0)
  const tier = total >= 60 ? 'High' : total >= 35 ? 'Medium' : 'Low'
  return { total, tier, factors, systems }
}

export function formatUsd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`
  return `$${Math.round(n)}`
}
