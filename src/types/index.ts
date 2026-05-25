export type Risk = 'high' | 'attention' | 'ok'

export interface Clause {
  id: string
  text: string
  riskId?: string
}

export interface ContractField {
  id: string
  label: string
  value: string
  risk: Risk
  note?: string
  aiExtracted?: boolean
}

export interface ContractSummary {
  counterparties: {
    party1: { name: string; inn?: string; ogrn?: string; role: string }
    party2: { name: string; inn?: string; ogrn?: string; role: string }
  }
  amount?: number
  currency?: string
  prepaymentPercent?: number
  deliveryDays?: number
  agentFeePercent?: number
  reportingPeriod?: string
  validUntil?: string
  governingCourt?: string
  fields: ContractField[]
}

export interface HistoryItem {
  id: string
  timestamp: string
  event: string
  actor: string
  note?: string
}

export interface HiddenDeadline {
  clause: string
  description: string
  daysFromSigning: number
  risk: Risk
  consequence: string
}

export interface TechRequirements {
  os: string[]
  uptime: string
  sla: string
  certifications: string[]
  integrations?: string[]
  dataResidency?: string
}

export interface Document {
  id: string
  title: string
  docType: string
  pages: number
  uploadedAt: string
  status: 'uploaded' | 'analyzing' | 'reviewed' | 'signed' | 'rejected'
  summary: ContractSummary
  history: HistoryItem[]
  aiGenerated?: string[]
  hiddenDeadlines?: HiddenDeadline[]
  techRequirements?: TechRequirements
  clauses?: Clause[]
}
