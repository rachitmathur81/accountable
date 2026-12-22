import { describe, expect, it } from 'vitest'
import { makeDeal, STAGES } from '../test/helpers'
import { inStage, moveCard, totals } from './board'
import { previewStage } from './stages'

const TODAY = '2026-12-22'
const deals = [
  makeDeal({ id: 1 }),
  makeDeal({ id: 2 }),
  makeDeal({ id: 3 }),
  makeDeal({ id: 4, stage: 'proposal', probability: 50 }),
]
const move = (id: number, to: 'new' | 'proposal' | 'won', index: number) => moveCard(deals, id, to, index, STAGES, TODAY)
const ids = (result: ReturnType<typeof move>, stage: 'new' | 'proposal' | 'won') => inStage(result.deals, stage).map((d) => d.id)

describe('moving a card', () => {
  it.each([
    [1, 2, [2, 3, 1], null],
    [1, 1, [2, 1, 3], 3],
    [3, 0, [3, 1, 2], 1],
  ])('moves card %i to place %i in its own column', (id, index, order, before) => {
    const result = move(id, 'new', index)
    expect(ids(result, 'new')).toEqual(order)
    expect(result.beforeId).toBe(before)
  })

  it('moves a card to another column, at its usual probability', () => {
    const result = move(2, 'proposal', 0)
    expect(ids(result, 'new')).toEqual([1, 3])
    expect(ids(result, 'proposal')).toEqual([2, 4])
    expect(result.beforeId).toBe(4)
    expect(result.deals.find((d) => d.id === 2)?.probability).toBe(50)
  })

  it('moves a card to an empty column', () => {
    expect(ids(move(2, 'won', 0), 'won')).toEqual([2])
  })
})

describe('totals', () => {
  it('adds up value and expected revenue', () => {
    expect(totals(deals)).toEqual({ count: 4, value: 400_000, expected: 80_000 })
    expect(totals([])).toEqual({ count: 0, value: 0, expected: 0 })
  })

  it('rounds once, after adding up, as the server does', () => {
    const small = makeDeal({ value_cents: 100, probability: 33 })
    expect(totals([small, small, small]).expected).toBe(100)
    expect(totals([makeDeal({ value_cents: 500, probability: 10 })]).expected).toBe(100)
    expect(totals([makeDeal({ value_cents: 499, probability: 10 })]).expected).toBe(0)
  })
})

describe('what a deal will look like at another stage', () => {
  const stage = (id: string) => STAGES.find((s) => s.id === id)!
  const late = makeDeal({ close_date: '2026-12-01', is_late: true })

  it('closes today, and is no longer late', () => {
    expect(previewStage(late, stage('won'), stage('new'), TODAY)).toMatchObject({
      close_date: TODAY, expected_close_date: '2026-12-01', is_late: false, probability: 100,
    })
  })

  it('gets its expected date back when reopened', () => {
    const won = makeDeal({ stage: 'won', close_date: TODAY, expected_close_date: '2026-12-01' })
    expect(previewStage(won, stage('new'), stage('won'), TODAY)).toMatchObject({
      close_date: '2026-12-01', expected_close_date: null, is_late: true, probability: 10,
    })
  })

  it('changes nothing at the same stage', () => {
    expect(previewStage(late, stage('new'), stage('new'), TODAY)).toBe(late)
  })
})
