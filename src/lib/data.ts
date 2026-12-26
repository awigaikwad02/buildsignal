import raw from '../data/permits.json'
import { scorePermit } from './scoring'
import type { Permit, ScoredPermit } from './types'

const records = raw.records as Permit[]

export const meta = raw.meta
export const referenceDate = records.reduce((max, r) => (r.issuedDate > max ? r.issuedDate : max), '')

export const permits: ScoredPermit[] = records.map((p) => ({ ...p, score: scorePermit(p, referenceDate) }))

export const byId = new Map(permits.map((p) => [p.id, p]))

export const categories = [...new Set(permits.map((p) => p.category))].sort()
export const cities = [...new Set(permits.map((p) => p.city))].sort()
export const areas = [...new Set(permits.map((p) => `${p.city} · ${p.area}`))].sort()

export const companyKey = (name: string) => name.toUpperCase().replace(/[.,]/g, '').replace(/\s+/g, ' ').trim()

export interface CompanyAgg {
  name: string
  roles: string[]
  projects: ScoredPermit[]
  cities: string[]
  totalValue: number
  avgScore: number
}

/** Company directory derived from the contacts listed on the permits themselves. */
export const companies: CompanyAgg[] = (() => {
  const m = new Map<string, CompanyAgg>()
  for (const p of permits) {
    for (const c of p.companies) {
      const key = companyKey(c.name)
      let agg = m.get(key)
      if (!agg) {
        agg = { name: c.name, roles: [], projects: [], cities: [], totalValue: 0, avgScore: 0 }
        m.set(key, agg)
      }
      if (!agg.roles.includes(c.role)) agg.roles.push(c.role)
      if (!agg.projects.includes(p)) {
        agg.projects.push(p)
        agg.totalValue += p.reportedCost ?? 0
      }
      if (!agg.cities.includes(p.city)) agg.cities.push(p.city)
    }
  }
  const list = [...m.values()]
  for (const a of list) a.avgScore = Math.round(a.projects.reduce((s, p) => s + p.score.total, 0) / a.projects.length)
  return list.sort((a, b) => b.projects.length - a.projects.length || b.avgScore - a.avgScore)
})()
