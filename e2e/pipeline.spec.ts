import { amount, card, cardsIn, column, dayFromNow, drag, expect, figure, names, shown, test } from './test.ts'

test.beforeEach(async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('article')).toHaveCount(60)
})

test('dragging to another column changes the stage, probability and totals at once', async ({ page }) => {
  const [open, expectedRevenue] = [figure(page, 'Open pipeline'), figure(page, 'Expected revenue')]
  const before = { open: await amount(open), expected: await amount(expectedRevenue) }

  // Hold the answer back, to see that the board doesn't wait for it.
  let release = () => {}
  const held = new Promise<void>((done) => (release = done))
  await page.route('**/move', async (route) => {
    await held
    await route.continue()
  })
  // $46,000 from 25% to 75%
  await drag(page, 'Stock control rollout', card(page, 'Patient records move'))
  expect((await names(cardsIn(page, 'Negotiation'))).slice(0, 3)).toEqual([
    'Solar roof, phase two', 'Stock control rollout', 'Patient records move',
  ])
  await expect(card(page, 'Stock control rollout')).toContainText('75%')
  expect(await amount(open)).toBe(before.open)
  expect(await amount(expectedRevenue)).toBe(before.expected + 23_000)
  await expect(column(page, 'Qualified')).toContainText('$153,600')
  await expect(column(page, 'Qualified')).toContainText('6 deals')
  await expect(column(page, 'Negotiation')).toContainText('$196,900')
  await expect(column(page, 'Negotiation')).toContainText('5 deals')

  const answered = page.waitForResponse('**/move')
  release()
  await answered
  await page.reload()
  await expect(page.getByRole('article')).toHaveCount(60)
  expect((await names(cardsIn(page, 'Negotiation'))).slice(0, 3)).toEqual([
    'Solar roof, phase two', 'Stock control rollout', 'Patient records move',
  ])
  await page.goto('/deals?search=stock control')
  await expect(page.getByRole('row').nth(1)).toContainText('Negotiation')
  await expect(page.getByRole('row').nth(1)).toContainText('75%')
})

test('a card stays where it is dropped in its own column', async ({ page }) => {
  await drag(page, 'Solar roof, phase two', card(page, 'Spring catalogue print'), 'below')
  const lower = ['Patient records move', 'Spring catalogue print', 'Solar roof, phase two', 'Pool control panels']
  await expect.poll(() => names(cardsIn(page, 'Negotiation'))).toEqual(lower)
  await expect(card(page, 'Solar roof, phase two')).toContainText('80%') // its own, set by hand
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect.poll(() => names(cardsIn(page, 'Negotiation'))).toEqual(lower)

  await drag(page, 'Spring catalogue print', card(page, 'Patient records move'))
  const higher = ['Spring catalogue print', 'Patient records move', 'Solar roof, phase two', 'Pool control panels']
  await expect.poll(() => names(cardsIn(page, 'Negotiation'))).toEqual(higher)
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect.poll(() => names(cardsIn(page, 'Negotiation'))).toEqual(higher)
})

test('cards can be moved with the keyboard', async ({ page }) => {
  await card(page, 'Clinic booking system').focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(150)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(300)
  await page.keyboard.press('Space')
  const order = ['Warehouse shelving refit', 'Autumn menu launch kit', 'Clinic booking system']
  await expect.poll(async () => (await names(cardsIn(page, 'New'))).slice(0, 3)).toEqual(order)
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect.poll(async () => (await names(cardsIn(page, 'New'))).slice(0, 3)).toEqual(order)
})

test('quick moves one after another all count', async ({ app, page }) => {
  await page.route('**/move', async (route) => {
    await new Promise((done) => setTimeout(done, 700))
    await route.continue()
  })
  await drag(page, 'Warehouse shelving refit', card(page, 'Showroom lighting'))
  await drag(page, 'Clinic booking system', card(page, 'Showroom lighting'))
  await drag(page, 'Warehouse shelving refit', card(page, 'Regional depot fit-out'))
  const top = async (stage: string, count: number) => (await names(cardsIn(page, stage))).slice(0, count)
  const check = async () => {
    expect(await top('Qualified', 2)).toEqual(['Clinic booking system', 'Showroom lighting'])
    expect(await top('Proposal', 2)).toEqual(['Warehouse shelving refit', 'Regional depot fit-out'])
  }
  await check()
  await expect
    .poll(async () => (await app.get<{ name: string; stage: string }[]>('/deals')).find((d) => d.name === 'Warehouse shelving refit')?.stage)
    .toBe('proposal')
  await page.waitForLoadState('networkidle')
  await check()
  await page.reload()
  await expect(page.getByRole('article')).toHaveCount(60)
  await check()
})

test('losing a deal asks for a reason, and reopening clears it', async ({ page }) => {
  const reason = page.getByRole('dialog')
  await drag(page, 'Pool control panels', card(page, 'Second depot survey'))
  await expect(reason).toContainText('Why was Pool control panels lost?')
  await reason.getByLabel(/Reason/).fill('Bought elsewhere')
  await reason.getByRole('button', { name: 'Save reason' }).click()
  await expect(card(page, 'Pool control panels')).toContainText(shown(dayFromNow(0)))
  await expect(card(page, 'Pool control panels')).toContainText('0%')
  await page.waitForLoadState('networkidle')

  await card(page, 'Pool control panels').getByRole('link').click()
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details).toContainText('Bought elsewhere')
  await expect(page.getByRole('list', { name: 'Timeline entries' })).toContainText('Moved from Negotiation to Lost')
  await page.goBack()

  await drag(page, 'Pool control panels', card(page, 'Warehouse shelving refit'))
  await expect(card(page, 'Pool control panels')).toContainText(shown(dayFromNow(12)))
  await page.waitForLoadState('networkidle')
  await card(page, 'Pool control panels').getByRole('link').click()
  await expect(details).toContainText('10%')
  await expect(details).not.toContainText('Bought elsewhere')
})

test('the reason can be skipped', async ({ page }) => {
  await drag(page, 'Pool control panels', card(page, 'Second depot survey'))
  await page.getByRole('button', { name: 'Skip' }).click()
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect.poll(async () => (await names(cardsIn(page, 'Lost')))[0]).toBe('Pool control panels')
})

test('a deal added in a column starts there, at the top', async ({ page }) => {
  await page.getByRole('button', { name: 'Add deal at Negotiation' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByLabel('Stage')).toHaveValue('negotiation')
  await form.getByLabel('Name').fill('Straight in')
  await form.getByLabel('Value in US dollars').fill('1000')
  await form.getByLabel('Expected close date').fill(dayFromNow(-1))
  await form.getByRole('button', { name: 'Add deal' }).click()
  await expect(cardsIn(page, 'Negotiation').first()).toContainText('Straight in')
  await expect(card(page, 'Straight in')).toContainText('75%')
  await expect(card(page, 'Straight in')).toContainText('Late')
})

test('late deals stand out on the board, in the table and on their page', async ({ page }) => {
  await expect(page.getByRole('article').filter({ hasText: 'Late' })).toHaveCount(4)
  await expect(card(page, 'Payroll changeover')).toContainText('Late')
  await page.goto('/deals?search=payroll')
  await expect(page.getByRole('row').nth(1)).toContainText('Late')
  await page.getByRole('link', { name: 'Payroll changeover' }).click()
  await expect(page.getByRole('main')).toContainText('Late')
})

test.describe('when a move is not saved', () => {
  test.use({ expectedErrors: /Failed to load resource/ })

  test('the card goes back and a message says so', async ({ page }) => {
    const before = await names(cardsIn(page, 'Proposal'))
    const revenue = await amount(figure(page, 'Expected revenue'))
    await page.route('**/move', (route) => route.fulfill({ status: 500, json: { message: 'Something went wrong. Try again.' } }))
    await drag(page, 'Showroom lighting', card(page, 'Regional depot fit-out'))
    await expect(page.getByText("That change wasn't saved. Something went wrong. Try again.")).toBeVisible()
    await expect.poll(() => names(cardsIn(page, 'Proposal'))).toEqual(before)
    await expect(column(page, 'Qualified').getByRole('article', { name: 'Showroom lighting' })).toBeVisible()
    expect(await amount(figure(page, 'Expected revenue'))).toBe(revenue)
  })
})
