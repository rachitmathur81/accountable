import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { localDate } from '../lib/format'
import { fakeApi, makeContact, makeDeal, makeOrganization, show, STAGES, type Call } from '../test/helpers'
import { ContactForm } from './contacts/dialogs'
import { DealForm } from './deals/dialogs'
import { OrganizationForm } from './organizations/dialogs'

const reads = {
  '/stages': STAGES,
  '/organizations': [makeOrganization({ id: 7, name: 'Acme' }), makeOrganization({ id: 8, name: 'Beta' })],
  '/contacts': [makeContact({ id: 5, name: 'Ada', organization_id: 7, organization_name: 'Acme' })],
}
const field = (name: string | RegExp) => screen.getByLabelText(name)
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const retype = async (name: string | RegExp, text: string) => {
  await userEvent.clear(field(name))
  await userEvent.type(field(name), text)
}

async function openDeal(record?: Parameters<typeof makeDeal>[0], answer?: (call: Call) => [number, unknown]) {
  const calls = fakeApi(reads, answer)
  const onClose = vi.fn()
  show(<DealForm record={record && makeDeal(record)} onClose={onClose} />)
  await screen.findByRole('dialog')
  return { calls, onClose }
}

describe('a form', () => {
  it('says what is needed beside each field, and sends nothing', async () => {
    const { calls } = await openDeal()
    await press('Add deal')
    expect(field('Name')).toHaveAccessibleDescription('This is needed.')
    expect(field('Value in US dollars')).toHaveAccessibleDescription('This is needed.')
    expect(field('Expected close date')).toHaveAccessibleDescription('Enter a date.')
    expect(calls).toEqual([])
  })

  it('keeps what was typed when the server refuses it', async () => {
    fakeApi(reads, () => [422, { message: 'Some details need correcting.', errors: { website: 'Enter a web address.' } }])
    const onClose = vi.fn()
    show(<OrganizationForm onClose={onClose} />)
    await userEvent.type(field('Name'), 'Acme')
    await userEvent.type(field(/Website/), 'nonsense')
    await press('Add organization')
    await waitFor(() => expect(field(/Website/)).toHaveAccessibleDescription('Enter a web address.'))
    expect(field(/Website/)).toHaveValue('nonsense')
    expect(field('Name')).toHaveValue('Acme')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('sends only what was edited', async () => {
    const calls = fakeApi(reads)
    const onClose = vi.fn()
    show(<ContactForm record={makeContact({ id: 5, phone: '1', organization_id: 7 })} onClose={onClose} />)
    await screen.findByRole('dialog')
    await userEvent.selectOptions(field(/Organization/), 'None')
    await retype(/Phone/, '2')
    await press('Save changes')
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls).toEqual([{ method: 'PATCH', path: '/contacts/5', body: { organization_id: null, phone: '2' } }])
  })

  it('asks before throwing away changes', async () => {
    const { onClose } = await openDeal()
    await userEvent.type(field('Name'), 'Half a deal')
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Discard your changes?')
    await press('Keep editing')
    expect(field('Name')).toHaveValue('Half a deal')
    await press('Cancel')
    await press('Discard changes')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('closes straight away when nothing has changed', async () => {
    const { onClose } = await openDeal()
    await press('Close')
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('the deal form', () => {
  it('adds a deal, with the contact choosing the organization', async () => {
    const { calls } = await openDeal()
    await userEvent.type(field('Name'), 'Big')
    await userEvent.selectOptions(field(/Main contact/), 'Ada, Acme')
    expect(field(/Organization/)).toHaveDisplayValue('Acme')
    await userEvent.type(field('Value in US dollars'), '1,250.50')
    await userEvent.type(field('Expected close date'), '2099-02-01')
    await press('Add deal')
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].body).toEqual({
      name: 'Big', contact_id: 5, organization_id: 7, stage: 'new', value_cents: 125_050,
      probability: 10, close_date: '2099-02-01', lost_reason: '',
    })
  })

  it('leaves an organization that was already chosen', async () => {
    await openDeal()
    await userEvent.selectOptions(field(/Organization/), 'Beta')
    await userEvent.selectOptions(field(/Main contact/), 'Ada, Acme')
    expect(field(/Organization/)).toHaveDisplayValue('Beta')
  })

  it('shows what a stage will do, and leaves the rules to the server', async () => {
    const { calls } = await openDeal({ id: 3 })
    await userEvent.selectOptions(field('Stage'), 'Won')
    expect(field(/Probability/)).toHaveValue('100')
    expect(field(/Probability/)).toHaveAttribute('readonly')
    expect(field('Close date')).toHaveValue(localDate())
    await press('Save changes')
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].body).toEqual({ stage: 'won' })
  })

  it('sends a probability typed after or before choosing a stage', async () => {
    const { calls } = await openDeal({ id: 3 })
    await retype(/Probability/, '40')
    await userEvent.selectOptions(field('Stage'), 'Proposal')
    expect(field(/Probability/)).toHaveValue('40')
    await press('Save changes')
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].body).toEqual({ stage: 'proposal', probability: 40 })
  })

  it('puts everything back when the stage is put back', async () => {
    await openDeal({ id: 3, probability: 15 })
    await userEvent.selectOptions(field('Stage'), 'Lost')
    expect(field(/Reason it was lost/)).toBeVisible()
    await userEvent.selectOptions(field('Stage'), 'New')
    expect(field(/Probability/)).toHaveValue('15')
    expect(field('Expected close date')).toHaveValue('2099-01-31')
  })

  it.each(['lots', '-5', '1.234'])('refuses "%s" as a value', async (typed) => {
    await openDeal()
    await userEvent.type(field('Value in US dollars'), typed)
    await press('Add deal')
    expect(field('Value in US dollars')).toHaveAccessibleDescription('Enter an amount like 25,000 or 1,250.50.')
  })
})
