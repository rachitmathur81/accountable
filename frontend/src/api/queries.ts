import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from './client'
import type { Contact, Dashboard, Deal, Organization, Stage, TimelineEntry } from './types'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // 'always' because the server is on this computer, so losing the internet doesn't matter.
      queries: {
        networkMode: 'always',
        retry: (failures, error) => !(error instanceof ApiError && error.status === 404) && failures < 1,
        retryDelay: 500,
      },
      mutations: { networkMode: 'always' },
    },
  })
}

const get = <T,>(path: string) => ({ queryKey: [path], queryFn: () => api<T>('GET', path) })

export const useOrganizations = () => useQuery(get<Organization[]>('/organizations'))
export const useOrganization = (id: number) => useQuery(get<Organization>(`/organizations/${id}`))
export const useContacts = () => useQuery(get<Contact[]>('/contacts'))
export const useContact = (id: number) => useQuery(get<Contact>(`/contacts/${id}`))
export const useDeals = () => useQuery(get<Deal[]>('/deals'))
export const useDeal = (id: number) => useQuery(get<Deal>(`/deals/${id}`))
export const useDashboard = () => useQuery(get<Dashboard>('/dashboard'))
export const useStages = () => useQuery({ ...get<Stage[]>('/stages'), staleTime: Infinity })

export type TimelineOwner = { contact_id: number } | { deal_id: number }

export const useTimeline = (owner: TimelineOwner) =>
  useQuery(
    get<TimelineEntry[]>(
      'deal_id' in owner ? `/deals/${owner.deal_id}/timeline` : `/contacts/${owner.contact_id}/timeline`,
    ),
  )

export type RecordPath = '/organizations' | '/contacts' | '/deals' | '/activities'

/** Records are linked, so one change can alter any screen. Everything on show is read again. */
export function useRefresh() {
  const client = useQueryClient()
  return () => client.invalidateQueries()
}

/** Adds a record, or changes one if there's an id. */
export function useSave<T>(path: RecordPath) {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: object }) =>
      id === undefined ? api<T>('POST', path, values) : api<T>('PATCH', `${path}/${id}`, values),
    onSuccess: refresh,
  })
}

export function useDelete(path: RecordPath) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `${path}/${id}`),
    onSuccess: (_result, id) => {
      // The record's own page may still be open for a moment. Don't ask for it again.
      const gone = (key: unknown) => String(key).startsWith(`${path}/${id}`) && !/^\d/.test(String(key).slice(`${path}/${id}`.length))
      return client.invalidateQueries({ predicate: (query) => !gone(query.queryKey[0]) })
    },
  })
}
