import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { answers } from './servers.ts'
import { expect, test } from './test.ts'

test('opens on the dashboard, with sample data in every section', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Dashboard | Accountable')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^\$[\d,]+ won so far this month$/)
  for (const panel of ['Sales funnel and open pipeline', 'Follow-ups', 'Recent activity', 'Revenue won by month', 'Deals won by month']) {
    await expect(page.getByRole('region', { name: panel })).toBeVisible()
  }

  const sections = page.getByRole('navigation', { name: 'Sections' })
  for (const [name, count] of [['Organizations', 26], ['Contacts', 60], ['Deals', 60]] as const) {
    await sections.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(page.getByText(`${count} ${name.toLowerCase()}`)).toBeVisible()
  }
  await sections.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.getByRole('article')).toHaveCount(60)
})

test('uses its own fonts', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replaceAll('"', ''))
  })
  expect(new Set(loaded)).toEqual(new Set(['Instrument Sans Variable', 'Instrument Serif', 'JetBrains Mono Variable']))
})

test('works when the computer is offline', async ({ page }) => {
  // The server is on this computer, so the browser saying it's offline must not stop anything.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => false })
    window.addEventListener('load', () => window.dispatchEvent(new Event('offline')))
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Organizations' }).click()
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByLabel('Name').fill('Offline Ltd')
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click()
  await expect(page.getByRole('link', { name: 'Offline Ltd' })).toBeVisible()
})

test.describe('when the server has stopped', () => {
  test.use({ expectedErrors: /Failed to load resource/ })

  test('says so, and carries on once it is back', async ({ app, page }) => {
    await app.stopBackend()
    try {
      await page.goto('/contacts')
      await expect(page.getByRole('alert')).toContainText("Can't reach Accountable")
    } finally {
      await app.startBackend()
    }
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByText('60 contacts')).toBeVisible()
  })

  test('says when a record is gone', async ({ page }) => {
    await page.goto('/deals/9999')
    await expect(page.getByText('This deal no longer exists.')).toBeVisible()
  })
})

const inUse = (port: number) =>
  new Promise<boolean>((done) => {
    const socket = connect({ port, host: '127.0.0.1' })
    socket.once('connect', () => done(!!socket.destroy()))
    socket.once('error', () => done(false))
  })

test('npm run dev starts everything', async ({ page }) => {
  test.setTimeout(90_000)
  test.skip((await inUse(8000)) || (await inUse(5173)), 'The app is already running on its usual ports')
  const folder = await mkdtemp(join(tmpdir(), 'accountable-dev-'))
  const dev = spawn('npm run dev', {
    shell: true,
    cwd: resolve(import.meta.dirname, '..'),
    env: { ...process.env, DATABASE_URL: `sqlite:///${join(folder, 'dev.db').replaceAll('\\', '/')}` },
    detached: process.platform !== 'win32',
    stdio: 'ignore',
  })
  try {
    await answers('http://127.0.0.1:5173/api/stages', 60_000)
    await page.goto('http://127.0.0.1:5173/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('won so far this month')
  } finally {
    await page.goto('about:blank')
    // Some of the tree may stop by itself first, so check the ports and not the result.
    if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(dev.pid)], { stdio: 'ignore' })
    else process.kill(-dev.pid!)
    await expect.poll(async () => (await inUse(8000)) || (await inUse(5173)), { timeout: 15_000 }).toBe(false)
    await rm(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  }
})
