import type { ContactStatus, Deal, Stage, StageId } from '../api/types'

export const STAGE_IDS: StageId[] = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']

export const stageName = (stage: StageId) => stage[0].toUpperCase() + stage.slice(1)

/** Fill colors, for marks in charts. */
export const STAGE_FILL: Record<StageId, string> = {
  new: 'var(--color-green)',
  qualified: 'var(--color-marigold)',
  proposal: 'var(--color-coral)',
  negotiation: 'var(--color-cerulean)',
  won: 'var(--color-ink)',
  lost: 'var(--color-line)',
}

/** Pale tint and dark text, for badges and panels. */
export const STAGE_TINT: Record<StageId, string> = {
  new: 'bg-green-tint text-green-text',
  qualified: 'bg-marigold-tint text-marigold-text',
  proposal: 'bg-coral-tint text-coral-text',
  negotiation: 'bg-cerulean-tint text-cerulean-text',
  won: 'bg-won-tint text-ink',
  lost: 'bg-lost-tint text-ink',
}

export const STATUS_NAME: Record<ContactStatus, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

export const STATUS_TINT: Record<ContactStatus, string> = {
  lead: 'bg-cerulean-tint text-cerulean-text',
  qualified: 'bg-marigold-tint text-marigold-text',
  customer: 'bg-green-tint text-green-text',
}

type StageFields = Pick<Deal, 'stage' | 'probability' | 'close_date' | 'expected_close_date' | 'is_late'>

/**
 * What a deal will look like at another stage, to show before the server has answered.
 * The rules themselves are in backend/accountable/services/stages.py, and the server's answer wins.
 */
export function previewStage<T extends StageFields>(deal: T, to: Stage, from: Stage, today: string): T {
  if (to.id === from.id) return deal
  const closeDate = !to.is_open ? today : from.is_open ? deal.close_date : (deal.expected_close_date ?? deal.close_date)
  return {
    ...deal,
    stage: to.id,
    probability: to.probability,
    close_date: closeDate,
    expected_close_date: to.is_open ? null : from.is_open ? deal.close_date : deal.expected_close_date,
    is_late: to.is_open && closeDate < today,
  }
}
