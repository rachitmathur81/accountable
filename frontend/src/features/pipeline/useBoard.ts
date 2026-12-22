import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { api } from '../../api/client'
import { useDeals, useRefresh, useStages } from '../../api/queries'
import type { Deal, StageId } from '../../api/types'
import { moveCard } from '../../lib/board'
import { localDate } from '../../lib/format'

/** Changes to the board are saved one at a time, in the order they were made. */
const scope = { id: 'board' }

/**
 * The board's deals. A dropped card moves at once. The board keeps showing its own version until
 * every change is saved, and then shows the server's. If a change fails, that puts the card back.
 */
export function useBoard() {
  const query = useDeals()
  const stages = useStages()
  const refresh = useRefresh()
  const [moved, setMoved] = useState<Deal[] | null>(null)
  const waiting = useRef(0)

  const save = useMutation({
    scope,
    mutationFn: ({ method, path, body }: { method: string; path: string; body: object }) => api<Deal>(method, path, body),
    onMutate: () => {
      waiting.current += 1
    },
    onError: (error) => toast.error(`That change wasn't saved. ${error.message}`),
    onSettled: async () => {
      waiting.current -= 1
      if (waiting.current) return
      await refresh()
      // Let the screen receive the server's version before dropping ours, so that nothing jumps.
      await new Promise((resolve) => setTimeout(resolve))
      if (!waiting.current) setMoved(null)
    },
  })

  const deals = moved ?? query.data
  return {
    queries: [query, stages],
    stages: stages.data,
    deals,
    move(id: number, to: StageId, index: number) {
      const after = moveCard(deals!, id, to, index, stages.data!, localDate())
      setMoved(after.deals)
      save.mutate({ method: 'POST', path: `/deals/${id}/move`, body: { stage: to, before_deal_id: after.beforeId } })
    },
    saveReason(id: number, reason: string) {
      save.mutate({ method: 'PATCH', path: `/deals/${id}`, body: { lost_reason: reason } })
    },
  }
}
