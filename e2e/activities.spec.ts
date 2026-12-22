import { dayFromNow, expect, saved, shown, test } from './test.ts'

for (const [kind, path] of [['contact', '/contacts/60'], ['deal', '/deals/8']]) {
  test(`log, edit, finish and delete an activity on a ${kind}`, async ({ page }) => {
    await page.goto(path)
    const timeline = page.getByRole('region', { name: 'Timeline' })
    const entries = timeline.getByRole('list', { name: 'Timeline entries' }).getByRole('listitem')
    const form = timeline.getByRole('form', { name: 'Log an activity' })

    await form.getByRole('button', { name: 'Log activity' }).click()
    await expect(form).toContainText('This is needed.')

    await form.getByText('Call').click()
    await form.getByLabel('What happened').fill('Talked about the zebra')
    await form.getByLabel(/Follow-up date/).fill(dayFromNow(-2))
    await form.getByRole('button', { name: 'Log activity' }).click()
    await expect(entries.first()).toContainText('Talked about the zebra')
    await expect(entries.first()).toContainText('Today')
    await expect(entries.first()).toContainText(`Follow-up overdue, ${shown(dayFromNow(-2))}`)
    await expect(entries.first().getByRole('img', { name: 'Call' })).toBeVisible()
    await expect(form.getByLabel('What happened')).toHaveValue('')

    await page.getByRole('button', { name: 'Edit activity: Talked about the zebra' }).click()
    const edit = page.getByRole('dialog')
    await edit.getByLabel('What happened').fill('Wrote about the zebra')
    await edit.getByText('Email').click()
    await edit.getByLabel(/Follow-up date/).fill(dayFromNow(3))
    await edit.getByRole('button', { name: 'Save changes' }).click()
    await expect(entries.first()).toContainText('Wrote about the zebra')
    await expect(entries.first().getByRole('img', { name: 'Email' })).toBeVisible()

    const done = page.getByRole('checkbox', { name: 'Done: Wrote about the zebra' })
    await done.click()
    await expect(done).toBeChecked()
    await expect(entries.first()).toContainText('Follow-up done')
    await page.reload()
    await expect(done).toBeChecked()
    await done.click()
    await expect(done).not.toBeChecked()

    await page.getByRole('button', { name: 'Delete activity: Wrote about the zebra' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete activity' }).click()
    await saved(page, 'Activity deleted')
    await expect(timeline).not.toContainText('zebra')
  })
}

test('an activity can be logged for an earlier time, but not a later one', async ({ page }) => {
  await page.goto('/deals/8')
  const form = page.getByRole('form', { name: 'Log an activity' })
  await form.getByLabel('What happened').fill('Long ago')
  await form.getByLabel('When').fill(`${dayFromNow(1)}T09:00`)
  await form.getByRole('button', { name: 'Log activity' }).click()
  await expect(form).toContainText("This can't be in the future.")
  await form.getByLabel('When').fill('2020-02-03T09:15')
  await form.getByRole('button', { name: 'Log activity' }).click()
  const last = page.getByRole('list', { name: 'Timeline entries' }).getByRole('listitem').last()
  await expect(last).toContainText('Long ago')
  await expect(last).toContainText('3 Feb 2020, 09:15')
})

test('a change of stage appears on the timelines of the deal and its contact', async ({ app, page }) => {
  const deal = await app.get<{ contact_id: number; name: string }>('/deals/8')
  await page.goto('/deals/8')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Stage').selectOption('Won')
  await expect(page.getByLabel('Close date')).toHaveValue(dayFromNow(0))
  await page.getByRole('button', { name: 'Save changes' }).click()
  const first = page.getByRole('list', { name: 'Timeline entries' }).getByRole('listitem').first()
  await expect(first).toContainText('Moved from New to Won')
  await expect(first.getByRole('button')).toHaveCount(0)

  await page.goto(`/contacts/${deal.contact_id}`)
  await expect(first).toContainText('Moved from New to Won')
  await first.getByRole('link', { name: deal.name }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(deal.name)
})
