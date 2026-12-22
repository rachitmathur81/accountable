import { expect, saved, test } from './test.ts'

test('filters contacts by each status', async ({ page }) => {
  await page.goto('/contacts')
  let total = 0
  for (const status of ['Lead', 'Qualified', 'Customer']) {
    await page.getByRole('button', { name: status, exact: true }).click()
    const rows = page.getByRole('row').filter({ has: page.getByRole('cell') })
    await expect(rows.filter({ hasNotText: status })).toHaveCount(0)
    await expect(rows.first()).toBeVisible()
    total += parseInt(await page.getByText(/^\d+ contacts$/).innerText())
  }
  expect(total).toBe(60)
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(page.getByText('60 contacts')).toBeVisible()
})

test('goes from an organization to a contact to a deal and back', async ({ app, page }) => {
  const deals = await app.get<{ name: string; contact_name: string; organization_name: string }[]>('/deals')
  const deal = deals.find((one) => one.name === 'Solar roof, phase two')!
  const title = page.getByRole('heading', { level: 1 })

  await page.goto('/organizations')
  await page.getByRole('link', { name: deal.organization_name }).click()
  await expect(title).toHaveText(deal.organization_name)
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('listitem')).toHaveCount(4)
  await page.getByRole('region', { name: 'Contacts' }).getByRole('link', { name: deal.contact_name }).click()
  await expect(title).toHaveText(deal.contact_name)
  await page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: deal.name }).click()
  await expect(title).toHaveText(deal.name)
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details).toContainText('$72,000')
  await details.getByRole('link', { name: deal.organization_name }).click()
  await expect(title).toHaveText(deal.organization_name)
})

for (const [path, what, name] of [
  ['/organizations/1', 'organization', 'Harrow & Pike Logistics'],
  ['/contacts/1', 'contact', 'Amara Cole'],
  ['/deals/1', 'deal', 'Warehouse shelving refit'],
]) {
  test(`edits and deletes from the page of a ${what}`, async ({ page }) => {
    await page.goto(path)
    const title = page.getByRole('heading', { level: 1 })
    await expect(title).toHaveText(name)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Name', { exact: true }).fill('Renamed')
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(title).toHaveText('Renamed')
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await page.getByRole('button', { name: `Delete ${what}` }).click()
    await saved(page, `${what[0].toUpperCase()}${what.slice(1)} deleted`)
    await expect(title).toHaveText(`${what[0].toUpperCase()}${what.slice(1)}s`)
    await expect(page.getByRole('link', { name: 'Renamed' })).toHaveCount(0)
  })
}
