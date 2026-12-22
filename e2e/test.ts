import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { App } from './servers.ts'

export { expect }

interface Fixtures {
  /** Console errors a test expects, such as Chrome's own when a request fails. */
  expectedErrors: RegExp | null
  cleanPage: void
}

/** Every test starts with the sample data, and fails on a console error or a request to the internet. */
export const test = base.extend<Fixtures, { app: App }>({
  app: [
    async ({}, use, worker) => {
      const app = await App.start(worker.parallelIndex)
      await use(app)
      await app.close()
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  baseURL: async ({ app }, use) => use(app.url),
  expectedErrors: [null, { option: true }],
  cleanPage: [
    async ({ app, page, expectedErrors }, use) => {
      await app.reset()
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error' && !expectedErrors?.test(message.text())) problems.push(message.text())
      })
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.protocol.startsWith('http') && url.hostname !== '127.0.0.1') problems.push(`Asked for ${url}`)
      })
      await use()
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

/** A local date some days from today, as YYYY-MM-DD. */
export function dayFromNow(days: number) {
  const day = new Date()
  day.setDate(day.getDate() + days)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** As the app shows it: 14 Mar 2027 */
export function shown(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

export const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
export const card = (page: Page, name: string) => page.getByRole('article', { name, exact: true })
export const cardsIn = (page: Page, name: string) => column(page, name).getByRole('article')
export const names = async (cards: Locator) => cards.evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')))

/** A figure beside a page's heading. */
export const figure = (page: Page, name: string) => page.locator('dl > div', { hasText: name }).locator('dd')

/** "$1,234" as 1234 */
export const amount = async (figure: Locator) => Number((await figure.innerText()).replace(/[$,]/g, ''))

/** Drags a card by mouse to just above or below another card, or onto an empty column. */
export async function drag(page: Page, name: string, target: Locator, place: 'above' | 'below' = 'above') {
  const from = (await card(page, name).boundingBox())!
  const middle = from.y + from.height / 2
  await page.mouse.move(from.x + from.width / 2, middle)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 8, middle + 6, { steps: 4 })
  const to = (await target.boundingBox())!
  const y = place === 'above' ? to.y + 15 : to.y + to.height - 15
  await page.mouse.move(to.x + to.width / 2, y, { steps: 12 })
  await page.waitForTimeout(200) // for the other cards to make room
  await page.mouse.up()
  await expect(page.locator('[data-rfd-draggable-id][style*="position: fixed"]')).toHaveCount(0)
}

export const saved = (page: Page, message: string) => expect(page.getByText(message, { exact: true }).last()).toBeVisible()
