import { useNavigate, useParams } from 'react-router'
import { useDeal } from '../../api/queries'
import type { Deal } from '../../api/types'
import { Timeline } from '../../components/activities'
import { PageHeading } from '../../components/Layout'
import { BackLink, Detail, RecordLink } from '../../components/links'
import { RecordActions } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { LateLabel, Panel, StageBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useEditing } from '../../lib/useEditing'
import { DealForm, DeleteDeal } from './dialogs'

export function DealPage() {
  const id = Number(useParams().id)
  const deal = useDeal(id)
  return (
    <>
      <BackLink to="deals" />
      <Ready queries={[deal]}>
        {() => (
          <>
            <Heading record={deal.data!} />
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-start gap-5">
              <Panel title="Details">
                <Details record={deal.data!} />
              </Panel>
              <Timeline key={id} owner={{ deal_id: id }} />
            </div>
          </>
        )}
      </Ready>
    </>
  )
}

function Heading({ record }: { record: Deal }) {
  const { open, edit, remove, close } = useEditing<Deal>()
  const navigate = useNavigate()
  return (
    <>
      <PageHeading
        title={record.name}
        note={
          <span className="flex items-center gap-2">
            <StageBadge stage={record.stage} />
            {record.is_late && <LateLabel />}
          </span>
        }
      >
        <RecordActions onEdit={() => edit(record)} onDelete={() => remove(record)} />
      </PageHeading>
      {open?.form === 'edit' && <DealForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && (
        <DeleteDeal record={open.record} onClose={close} onDeleted={() => navigate('/deals', { replace: true })} />
      )}
    </>
  )
}

function Details({ record }: { record: Deal }) {
  const isOpen = record.stage !== 'won' && record.stage !== 'lost'
  return (
    <dl className="grid gap-3.5">
      <Detail name="Value">
        <span className="num text-[25px] font-semibold">{money(record.value_cents)}</span>
      </Detail>
      <Detail name="Probability of close">
        <span className="num">{record.probability}%</span>
      </Detail>
      <Detail name={isOpen ? 'Expected close date' : 'Close date'}>
        <span className="num">{formatDate(record.close_date)}</span>
      </Detail>
      {record.stage === 'lost' && <Detail name="Reason it was lost">{record.lost_reason}</Detail>}
      <Detail name="Organization">
        {record.organization_id && (
          <RecordLink to="organizations" id={record.organization_id} className="underline">
            {record.organization_name}
          </RecordLink>
        )}
      </Detail>
      <Detail name="Main contact">
        {record.contact_id && (
          <RecordLink to="contacts" id={record.contact_id} className="underline">
            {record.contact_name}
          </RecordLink>
        )}
      </Detail>
    </dl>
  )
}
