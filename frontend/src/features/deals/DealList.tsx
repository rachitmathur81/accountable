import type { Deal } from '../../api/types'
import { RecordLink } from '../../components/links'
import { Empty } from '../../components/states'
import { LateLabel, StageBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'

/** The deals on an organization's or contact's page. */
export function DealList({ deals, empty }: { deals: Deal[]; empty: string }) {
  if (!deals.length) return <Empty>{empty}</Empty>
  return (
    <ul>
      {deals.map((deal) => (
        <li key={deal.id} className="flex items-center justify-between gap-4 py-2">
          <div className="min-w-0">
            <RecordLink to="deals" id={deal.id}>
              {deal.name}
            </RecordLink>
            <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
              <span className="num">{money(deal.value_cents)}</span>
              <span className="num">{formatDate(deal.close_date)}</span>
              {deal.is_late && <LateLabel />}
            </p>
          </div>
          <StageBadge stage={deal.stage} />
        </li>
      ))}
    </ul>
  )
}
