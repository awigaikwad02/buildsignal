export interface Company {
  name: string
  role: string
}

export interface Permit {
  id: string
  permitNumber: string
  city: 'Chicago' | 'New York'
  area: string
  neighborhood?: string
  address: string
  category: string
  rawType: string
  description: string
  issuedDate: string
  appliedDate: string | null
  status: string
  reportedCost: number | null
  lat: number | null
  lng: number | null
  floors?: string
  companies: Company[]
  contactsWithheld: number
  sourceUrl: string
  datasetUrl: string
}

export interface ScoreFactor {
  key: 'category' | 'systems' | 'scale' | 'recency'
  label: string
  points: number
  max: number
  reasons: string[]
}

export interface Score {
  total: number
  tier: 'High' | 'Medium' | 'Low'
  factors: ScoreFactor[]
  systems: string[]
}

export interface ScoredPermit extends Permit {
  score: Score
}
