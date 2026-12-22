import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '../api/client'
import { Button } from './ui'

export function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-[20px] bg-white px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children}
    </div>
  )
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-muted">{children}</p>

type AnyQuery = Pick<UseQueryResult<unknown>, 'data' | 'error' | 'refetch'>

/** Shows the page once every query has data. Until then, it says it's loading or what went wrong. */
export function Ready({ queries, children }: { queries: AnyQuery[]; children: () => ReactNode }) {
  if (queries.every((query) => query.data !== undefined)) return children()

  const error = queries.find((query) => query.data === undefined && query.error)?.error
  if (!error) {
    return (
      <p role="status" className="py-14 text-center text-muted">
        Loading
      </p>
    )
  }
  const missing = error instanceof ApiError && error.status === 404
  return (
    <div role="alert">
      <Message title={error.message}>
        {!missing && (
          <Button look="soft" onClick={() => queries.forEach((query) => query.data === undefined && query.refetch())}>
            Try again
          </Button>
        )}
      </Message>
    </div>
  )
}
