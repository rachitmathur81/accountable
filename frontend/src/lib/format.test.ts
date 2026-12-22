import { describe, expect, it } from 'vitest'
import { formatDate, formatMoment, localDate, longMonth, money, moneyInput, parseMoney, plural, shortMoney, shortMonth } from './format'

describe('money', () => {
  it.each([
    [0, '$0'],
    [4_800_000, '$48,000'],
    [4_800_050, '$48,000.50'],
    [5, '$0.05'],
    [100_000_000_000, '$1,000,000,000'],
  ])('shows %i cents as %s', (cents, shown) => expect(money(cents)).toBe(shown))

  it('shortens amounts for axes', () => {
    expect([0, 4_800_000, 9_550_000, 125_000_000].map(shortMoney)).toEqual(['$0', '$48K', '$95.5K', '$1.3M'])
  })

  it.each([
    ['25000', 2_500_000],
    ['25,000', 2_500_000],
    [' $1,250.50 ', 125_050],
    ['1250.5', 125_050],
    ['0', 0],
    ['0.07', 7],
    ['1,234,567.89', 123_456_789],
  ])('reads %s', (typed, cents) => expect(parseMoney(typed)).toBe(cents))

  it.each(['', 'lots', '-5', '1.234', '1,00', '12,34,567', '1e5', '5 000', '.'])('refuses "%s"', (typed) =>
    expect(parseMoney(typed)).toBeUndefined(),
  )

  it.each([0, 7, 4_800_000, 125_050])('reads back what a form shows for %i cents', (cents) =>
    expect(parseMoney(moneyInput(cents))).toBe(cents),
  )
})

describe('dates', () => {
  it('never moves a date to another day', () => {
    expect(formatDate('2027-03-14')).toBe('14 Mar 2027')
    expect(formatDate('2027-01-01')).toBe('1 Jan 2027')
    expect(formatDate('2026-12-31')).toBe('31 Dec 2026')
  })

  it('names months', () => {
    expect(shortMonth('2027-03')).toBe('Mar')
    expect(longMonth('2027-12')).toBe('December')
  })

  it('uses the local date, not the date in UTC', () => {
    expect(localDate(new Date(2027, 2, 4, 0, 5))).toBe('2027-03-04')
    expect(localDate(new Date(2027, 2, 4, 23, 55))).toBe('2027-03-04')
  })

  it('says when something happened', () => {
    const now = new Date(2027, 2, 1, 9, 0)
    const at = (...parts: [number, number, number, number, number]) => formatMoment(new Date(...parts).toISOString(), now)
    expect(at(2027, 2, 1, 8, 5)).toBe('Today, 08:05')
    expect(at(2027, 1, 28, 23, 59)).toBe('Yesterday, 23:59')
    expect(at(2027, 1, 27, 12, 0)).toBe('27 Feb 2027, 12:00')
  })
})

it('counts things', () => {
  expect(plural(1, 'deal')).toBe('1 deal')
  expect(plural(0, 'deal')).toBe('0 deals')
  expect(plural(2, 'activity', 'activities')).toBe('2 activities')
})
