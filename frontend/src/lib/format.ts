const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const compact = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1, minimumFractionDigits: 0,
})

/** $48,000, or $48,000.50 when there are cents. */
export const money = (cents: number) => (cents % 100 ? exact : whole).format(cents / 100)

/** $48K, for chart axes. */
export const shortMoney = (cents: number) => compact.format(cents / 100)

/** Reads a typed amount such as "$1,250.50" as cents. Undefined if it isn't an amount. */
export function parseMoney(typed: string): number | undefined {
  const text = typed.trim().replace(/^\$\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(text)) return undefined
  const [dollars, cents = ''] = text.replaceAll(',', '').split('.')
  return Number(dollars) * 100 + Number(cents.padEnd(2, '0'))
}

/** An amount as it's put in a form: 48000, or 48000.50. */
export const moneyInput = (cents: number) => (cents / 100).toFixed(cents % 100 ? 2 : 0)

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`

// Dates are YYYY-MM-DD text all the way through. Turning one into a Date would read it as midnight
// UTC, which is the day before in some places.

/** 14 Mar 2027 */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** Mar, from 2027-03 */
export const shortMonth = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1]

/** March, from 2027-03 */
export const longMonth = (month: string) => LONG_MONTHS[Number(month.slice(5, 7)) - 1]

const two = (n: number) => String(n).padStart(2, '0')

/** The local date of a moment, as YYYY-MM-DD. */
export const localDate = (moment = new Date()) =>
  `${moment.getFullYear()}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}`

const localTime = (moment: Date) => `${two(moment.getHours())}:${two(moment.getMinutes())}`

/** A moment as a date and time field takes it: 2027-03-14T09:30 */
export const dateTimeInput = (moment = new Date()) => `${localDate(moment)}T${localTime(moment)}`

/** When something happened: "Today, 10:40", "Yesterday, 16:05" or "14 Mar 2027, 09:30" */
export function formatMoment(at: string, now = new Date()) {
  const moment = new Date(at)
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const date = localDate(moment)
  const day =
    date === localDate(now) ? 'Today' : date === localDate(yesterday) ? 'Yesterday' : formatDate(date)
  return `${day}, ${localTime(moment)}`
}
