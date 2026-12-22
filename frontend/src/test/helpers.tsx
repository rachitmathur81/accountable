import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '../api/queries'
import type { Contact, Deal, Organization, Stage } from '../api/types'

export const STAGES: Stage[] = [
  { id: 'new', name: 'New', probability: 10, is_open: true },
  { id: 'qualified', name: 'Qualified', probability: 25, is_open: true },
  { id: 'proposal', name: 'Proposal', probability: 50, is_open: true },
  { id: 'negotiation', name: 'Negotiation', probability: 75, is_open: true },
  { id: 'won', name: 'Won', probability: 100, is_open: false },
  { id: 'lost', name: 'Lost', probability: 0, is_open: false },
]

export const makeDeal = (deal: Partial<Deal> = {}): Deal => ({
  id: 1, name: 'Deal', organization_id: null, organization_name: null, contact_id: null, contact_name: null,
  stage: 'new', value_cents: 100_000, probability: 10, close_date: '2099-01-31', expected_close_date: null,
  lost_reason: null, position: 0, is_late: false, activity_count: 0, ...deal,
})

export const makeOrganization = (organization: Partial<Organization> = {}): Organization => ({
  id: 1, name: 'Acme', website: null, industry: null, notes: null,
  contact_count: 0, deal_count: 0, open_deal_count: 0, open_value_cents: 0, ...organization,
})

export const makeContact = (contact: Partial<Contact> = {}): Contact => ({
  id: 1, name: 'Ada', email: null, phone: null, job_title: null, status: 'lead',
  organization_id: null, organization_name: null, deal_count: 0, activity_count: 0, ...contact,
})

export interface Call {
  method: string
  path: string
  body: Record<string, unknown>
}

/** Stands in for the server. Returns the changes it was asked to make. */
export function fakeApi(reads: Record<string, unknown>, answer: (call: Call) => [status: number, body: unknown] = () => [200, {}]) {
  const calls: Call[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const path = url.replace('/api', '')
    if ((init.method ?? 'GET') === 'GET') return Response.json(reads[path])
    const call = { method: init.method!, path, body: init.body ? JSON.parse(String(init.body)) : {} }
    calls.push(call)
    const [status, body] = answer(call)
    return Response.json(body, { status })
  })
  return calls
}

export const address = { current: '' }

function Address() {
  const { pathname, search } = useLocation()
  address.current = pathname + search
  return null
}

export const show = (children: ReactNode, at = '/') =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[at]}>
        {children}
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  )
