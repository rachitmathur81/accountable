// What the API sends. Matches backend/accountable/schemas.py.

export type StageId = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type ContactStatus = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email'

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  deal_count: number
  open_deal_count: number
  open_value_cents: number
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: ContactStatus
  organization_id: number | null
  organization_name: string | null
  deal_count: number
  activity_count: number
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: StageId
  value_cents: number
  probability: number
  close_date: string
  expected_close_date: string | null
  lost_reason: string | null
  position: number
  is_late: boolean
  activity_count: number
}

export interface Stage {
  id: StageId
  name: string
  probability: number
  is_open: boolean
}

export type FollowUpState = 'overdue' | 'today' | 'upcoming' | 'done'

export interface TimelineEntry {
  kind: 'activity' | 'stage'
  id: number
  type: ActivityType | null
  description: string
  at: string
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  follow_up_date: string | null
  follow_up_state: FollowUpState | null
}

export interface FunnelStage {
  stage: StageId
  reached_count: number
  reached_cents: number
  open_count: number
  open_cents: number
  expected_cents: number
}

export interface MonthWon {
  month: string
  revenue_cents: number
  deal_count: number
}

export interface Dashboard {
  today: string
  months: MonthWon[]
  open_count: number
  open_cents: number
  expected_cents: number
  late_count: number
  funnel: FunnelStage[]
  follow_ups: TimelineEntry[]
  recent: TimelineEntry[]
}
