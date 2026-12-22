import type { Page } from '@playwright/test'
import { dayFromNow, expect, saved, shown, test } from './test.ts'

interface Table {
  path: string
  what: string
  add: (page: Page) => Promise<void>
  /** Text in the new record's row. */
  row: string[]
  search: string
  sortBy: string
  deleteMessage: RegExp
}

const tables: Table[] = [
  {
    path: '/organizations',
    what: 'organization',
    async add(page) {
      await page.getByLabel(/Website/).fill('zebra.example.com')
      await page.getByLabel(/Industry/).fill('Astronomy')
    },
    row: ['zebra.example.com', 'Astronomy', '$0'],
    search: 'ASTRONOMY',
    sortBy: 'Industry',
    deleteMessage: /no contacts or deals/,
  },
  {
    path: '/contacts',
    what: 'contact',
    async add(page) {
      await page.getByRole('combobox', { name: 'Status' }).selectOption('Qualified')
      await page.getByLabel(/Organization/).selectOption('Greenway Energy')
      await page.getByLabel(/Email/).fill('zebra@example.org')
    },
    row: ['Greenway Energy', 'zebra@example.org', 'Qualified'],
    search: 'ZEBRA@EXAMPLE.ORG',
    sortBy: 'Status',
    deleteMessage: /No activities/,
  },
  {
    path: '/deals',
    what: 'deal',
    async add(page) {
      await page.getByLabel(/Main contact/).selectOption('Tom Ashdown, Greenway Energy')
      await page.getByLabel('Value in US dollars').fill('12,345.50')
      await page.getByRole('combobox', { name: 'Stage' }).selectOption('Proposal')
      await page.getByLabel('Expected close date').fill(dayFromNow(30))
    },
    row: ['Greenway Energy', 'Tom Ashdown', 'Proposal', '$12,345.50', '50%', shown(dayFromNow(30))],
    search: 'zebra',
    sortBy: 'Value',
    deleteMessage: /organization and main contact will be kept/,
  },
]

for (const table of tables) {
  test(`add, find, sort, edit and delete a ${table.what}`, async ({ app, page }) => {
    const row = (name: string) => page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })
    await page.goto(table.path)

    await page.getByRole('button', { name: `Add ${table.what}` }).click()
    await page.getByLabel('Name', { exact: true }).fill('Zebra')
    await table.add(page)
    await page.getByRole('dialog').getByRole('button', { name: `Add ${table.what}` }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    const search = page.getByRole('searchbox')
    await search.fill(table.search)
    for (const text of table.row) await expect(row('Zebra')).toContainText(text)
    await expect(page.getByText(`1 ${table.what}`, { exact: true })).toBeVisible()

    await search.fill('')
    const header = page.getByRole('columnheader', { name: table.sortBy })
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'ascending')
    const first = await page.getByRole('row').nth(1).innerText()
    await header.getByRole('button').click()
    await expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(await page.getByRole('row').nth(1).innerText()).not.toBe(first)

    await search.fill('zebra')
    await page.getByRole('button', { name: 'Edit Zebra' }).click()
    await page.getByLabel('Name', { exact: true }).fill('Zebra Two')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(row('Zebra Two')).toBeVisible()

    await page.reload()
    await expect(row('Zebra Two')).toBeVisible()
    await app.restart()
    await page.reload()
    await expect(row('Zebra Two')).toBeVisible()

    await page.getByRole('button', { name: 'Delete Zebra Two' }).click()
    const question = page.getByRole('alertdialog')
    await expect(question).toContainText('Delete Zebra Two?')
    await expect(question).toContainText(table.deleteMessage)
    await question.getByRole('button', { name: 'Cancel' }).click()
    await expect(row('Zebra Two')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete Zebra Two' })).toBeFocused()

    await page.getByRole('button', { name: 'Delete Zebra Two' }).click()
    await question.getByRole('button', { name: `Delete ${table.what}` }).click()
    await expect(page.getByText(`No ${table.what}s match your search.`)).toBeVisible()
    await page.reload()
    await expect(page.getByText(`No ${table.what}s match your search.`)).toBeVisible()
  })
}

test('deleting an organization keeps its contacts and deals', async ({ page }) => {
  await page.goto('/organizations?search=greenway')
  await page.getByRole('button', { name: 'Delete Greenway Energy' }).click()
  await expect(page.getByRole('alertdialog')).toContainText("It has 2 contacts and 4 deals. They'll be kept, with no organization.")
  await page.getByRole('button', { name: 'Delete organization' }).click()
  await saved(page, 'Organization deleted')
  await page.goto('/contacts?search=ashdown')
  await expect(page.getByRole('row').nth(1)).toContainText('Tom Ashdown')
  await expect(page.getByRole('row').nth(1)).not.toContainText('Greenway')
  await page.goto('/deals?search=solar')
  await expect(page.getByText('2 deals')).toBeVisible()
})

test('the reset brings back the sample data while the app is running', async ({ app, page }) => {
  await page.goto('/deals?search=van branding')
  await page.getByRole('button', { name: 'Delete Van branding' }).click()
  await page.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByText('No deals match')).toBeVisible()
  await app.reset()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Van branding' })).toBeVisible()
})

test('going back from a record shows the same view', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Customer' }).click()
  await page.getByRole('button', { name: 'Job title' }).click()
  await page.getByRole('searchbox').pressSequentially('manager', { delay: 15 })
  const rows = page.getByRole('row')
  await expect(page).toHaveURL(/status=customer&sort=job_title&search=manager/)
  const before = await rows.allInnerTexts()
  expect(before.length).toBeGreaterThan(3)

  for (const back of [() => page.goBack(), () => page.getByRole('link', { name: 'All contacts' }).click()]) {
    await rows.nth(2).getByRole('link').first().click()
    await expect(page.getByRole('region', { name: 'Timeline' })).toBeVisible()
    await back()
    await expect(page.getByRole('searchbox')).toHaveValue('manager')
    expect(await rows.allInnerTexts()).toEqual(before)
  }
})

test('sorting and then searching at once keeps both', async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.getByText('60 contacts')).toBeVisible()
  // Quicker than Playwright's own clicks, so that the page has no time to draw between the two.
  await page.evaluate(async () => {
    const sort = [...document.querySelectorAll<HTMLButtonElement>('th button')].find((one) => one.innerText === 'Job title')!
    const box = document.querySelector<HTMLInputElement>('input[type=search]')!
    sort.click()
    await Promise.resolve()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, 'manager')
    box.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await expect(page).toHaveURL(/sort=job_title&search=manager/)
})

test('a form keeps what was typed until it is right', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name').fill('Half done')
  await form.getByLabel('Value in US dollars').fill('lots')
  await form.getByRole('button', { name: 'Add deal' }).click()
  await expect(form).toContainText('Enter an amount like 25,000 or 1,250.50.')
  await expect(form).toContainText('Enter a date.')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(form.getByLabel('Name')).toHaveValue('Half done')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(form).toHaveCount(0)
})
