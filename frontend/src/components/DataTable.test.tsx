import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ContactsPage } from '../features/contacts/ContactsPage'
import { DealsPage } from '../features/deals/DealsPage'
import { address, fakeApi, makeContact, makeDeal, show, STAGES } from '../test/helpers'

const contacts = [
  makeContact({ id: 1, name: 'bob', organization_name: 'Zeta', organization_id: 1, status: 'customer' }),
  makeContact({ id: 2, name: 'Ada', phone: '555-0100' }),
  makeContact({ id: 3, name: 'Cy', organization_name: 'acme', organization_id: 2, status: 'qualified' }),
]

const names = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('link')[0].textContent)
const sortBy = (name: string) => userEvent.click(screen.getByRole('button', { name }))

async function showContacts(at = '/contacts', rows = contacts) {
  fakeApi({ '/contacts': rows, '/organizations': [] })
  show(<ContactsPage />, at)
  await screen.findByRole('table')
}

describe('a table', () => {
  it('starts sorted by name, without minding capitals', async () => {
    await showContacts()
    expect(names()).toEqual(['Ada', 'bob', 'Cy'])
    await sortBy('Name')
    expect(names()).toEqual(['Cy', 'bob', 'Ada'])
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'descending')
  })

  it('puts empty values last in both directions', async () => {
    await showContacts()
    await sortBy('Organization')
    expect(names()).toEqual(['Cy', 'bob', 'Ada'])
    await sortBy('Organization')
    expect(names()).toEqual(['bob', 'Cy', 'Ada'])
  })

  it('searches every field the spec lists, in any case', async () => {
    await showContacts()
    const box = screen.getByRole('searchbox')
    await userEvent.type(box, 'ZET')
    expect(names()).toEqual(['bob'])
    expect(screen.getByRole('status')).toHaveTextContent('1 contact')
    await userEvent.clear(box)
    await userEvent.type(box, '0100')
    expect(names()).toEqual(['Ada'])
    await userEvent.type(box, 'x')
    expect(screen.getByText('No contacts match your search.')).toBeVisible()
  })

  it('filters by status', async () => {
    await showContacts()
    await userEvent.click(screen.getByRole('button', { name: 'Qualified' }))
    expect(names()).toEqual(['Cy'])
    await userEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(names()).toHaveLength(3)
  })

  it('keeps what it shows in the address', async () => {
    await showContacts()
    await sortBy('Organization')
    await userEvent.type(screen.getByRole('searchbox'), 'z')
    await userEvent.click(screen.getByRole('button', { name: 'Customer' }))
    expect(address.current).toBe('/contacts?sort=organization&search=z&status=customer')
  })

  it('opens as its address says', async () => {
    await showContacts('/contacts?sort=-name&search=e')
    expect(names()).toEqual(['Cy', 'bob'])
    expect(screen.getByRole('searchbox')).toHaveValue('e')
  })

  it('shows 25 rows a page, and goes back to the first page for a search', async () => {
    const many = Array.from({ length: 60 }, (_, i) => makeContact({ id: i + 1, name: `Person ${i + 1}` }))
    await showContacts('/contacts', many)
    expect(names()).toHaveLength(25)
    expect(names()[1]).toBe('Person 2') // not Person 10
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(names()).toHaveLength(10)
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('60 contacts')
    await userEvent.type(screen.getByRole('searchbox'), 'Person 1')
    expect(names()[0]).toBe('Person 1')
  })

  it('offers to add the first record', async () => {
    await showContacts('/contacts', [])
    expect(screen.getByText('There are no contacts yet.')).toBeVisible()
  })
})

it('sorts stages in pipeline order', async () => {
  const deals = STAGES.map((stage, i) => makeDeal({ id: i + 1, name: stage.name, stage: stage.id })).reverse()
  fakeApi({ '/deals': deals, '/stages': STAGES, '/contacts': [], '/organizations': [] })
  show(<DealsPage />, '/deals?sort=stage')
  await screen.findByRole('table')
  expect(names()).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
})
