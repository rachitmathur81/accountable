import type { Deal, Stage, StageId } from '../api/types'
import { previewStage } from './stages'

export interface Totals {
  count: number
  value: number
  expected: number
}

/** Figures in cents. Expected revenue is rounded once to a whole dollar, as the server does. */
export function totals(deals: Pick<Deal, 'value_cents' | 'probability'>[]): Totals {
  const value = deals.reduce((sum, deal) => sum + deal.value_cents, 0)
  const weighted = deals.reduce((sum, deal) => sum + deal.value_cents * deal.probability, 0)
  return { count: deals.length, value, expected: Math.floor((weighted + 5000) / 10000) * 100 }
}

export const inStage = (deals: Deal[], stage: StageId) => deals.filter((deal) => deal.stage === stage)

/**
 * The deals after a card is dropped at `index` in a column, and the card it now sits before.
 * Deals are in board order: by stage, then by place in the column.
 */
export function moveCard(deals: Deal[], id: number, to: StageId, index: number, stages: Stage[], today: string) {
  const find = (stage: StageId) => stages.find((s) => s.id === stage)!
  const card = deals.find((deal) => deal.id === id)!
  const moved = previewStage(card, find(to), find(card.stage), today)
  const rest = deals.filter((deal) => deal.id !== id)
  const column = inStage(rest, to)
  const before = column[index]
  column.splice(index, 0, moved)
  return {
    deals: stages.flatMap((stage) => (stage.id === to ? column : inStage(rest, stage.id))),
    beforeId: before?.id ?? null,
  }
}
