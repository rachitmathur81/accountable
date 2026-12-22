import { amount, card, dayFromNow, drag, expect, figure, saved, shown, test } from './test.ts'

test('winning a deal changes every figure', async ({ page }) => {
  const revenue = async () => Number((await page.getByRole('heading', { level: 1 }).innerText()).match(/^\$([\d,]+)/)![1].replaceAll(',', ''))
  const read = async () => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('won so far this month')
    return {
      revenue: await revenue(),
      won: await amount(figure(page, 'Deals won this month')),
      open: await amount(figure(page, 'Open pipeline')),
      expected: await amount(figure(page, 'Expected revenue')),
    }
  }
  await page.goto('/')
  const before = await read()

  await page.getByRole('link', { name: 'Pipeline', exact: true }).click()
  expect(await amount(figure(page, 'Open pipeline'))).toBe(before.open)
  expect(await amount(figure(page, 'Expected revenue'))).toBe(before.expected)
  // $72,000 at 80%
  await drag(page, 'Solar roof, phase two', card(page, 'Head office furniture'))
  await page.waitForLoadState('networkidle')
  const board = { open: await amount(figure(page, 'Open pipeline')), expected: await amount(figure(page, 'Expected revenue')) }

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(figure(page, 'Deals won this month')).toHaveText(String(before.won + 1))
  const after = await read()
  expect(after).toEqual({
    revenue: before.revenue + 72_000,
    won: before.won + 1,
    open: before.open - 72_000,
    expected: before.expected - 57_600,
  })
  expect(board).toEqual({ open: after.open, expected: after.expected })
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem').first()).toContainText('Moved from Negotiation to Won')
  const funnel = page.getByRole('region', { name: 'Sales funnel and open pipeline' })
  await expect(funnel).toContainText(`${after.won} won this month`)
  await expect(funnel).toContainText('25 deals reached this')
})

test('a follow-up shows until it is done, and can be undone', async ({ app, page }) => {
  await app.post('/activities', { type: 'call', description: 'Ring about the zebra', deal_id: 21, follow_up_date: dayFromNow(-30) })
  await page.goto('/')
  const followUps = page.getByRole('region', { name: 'Follow-ups' })
  const overdue = followUps.getByRole('region', { name: 'Overdue' })
  await expect(overdue.getByRole('listitem').first()).toContainText('Ring about the zebra')
  await expect(overdue.getByRole('listitem').first()).toContainText(shown(dayFromNow(-30)))
  await expect(followUps.getByRole('region', { name: 'Due today' }).getByRole('listitem')).toHaveCount(2)
  await expect(followUps.getByRole('region', { name: 'Upcoming' })).toBeVisible()

  await overdue.getByRole('checkbox', { name: 'Done: Ring about the zebra' }).click()
  await saved(page, 'Follow-up done')
  await expect(followUps).not.toContainText('zebra')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(overdue).toContainText('Ring about the zebra')
})

test('follow-ups and recent activity open their records', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1 })
  await page.goto('/')
  await page.getByRole('region', { name: 'Follow-ups' }).getByRole('link', { name: 'Priya Nair' }).click()
  await expect(title).toHaveText('Priya Nair')
  await page.goBack()
  const recent = page.getByRole('region', { name: 'Recent activity' })
  await expect(recent.getByRole('listitem')).toHaveCount(10)
  const link = recent.getByRole('link').first()
  const name = await link.innerText()
  await link.click()
  await expect(title).toHaveText(name)
})

test('charts show exact figures on hover', async ({ page }) => {
  await page.goto('/')
  const chart = page.getByRole('region', { name: 'Revenue won by month' }).locator('svg').first()
  const box = (await chart.boundingBox())!
  await page.mouse.move(box.x + box.width - 40, box.y + box.height / 2)
  await expect(page.getByRole('region', { name: 'Revenue won by month' })).toContainText('3 deals won')
})
