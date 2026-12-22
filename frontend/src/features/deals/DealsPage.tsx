import { useDeals } from '../../api/queries'
import type { Deal } from '../../api/types'
import { byText, DataTable, type Columns } from '../../components/DataTable'
import { PageHeading } from '../../components/Layout'
import { RecordLink } from '../../components/links'
import { AddAction } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { LateLabel, StageBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { STAGE_IDS, stageName } from '../../lib/stages'
import { useEditing } from '../../lib/useEditing'
import { DealForm, DeleteDeal } from './dialogs'

const columns: Columns<Deal> = [
  {
    accessorKey: 'name',
    header: 'Name',
    sortFn: byText,
    cell: ({ row }) => (
      <RecordLink to="deals" id={row.original.id}>
        {row.original.name}
      </RecordLink>
    ),
  },
  {
    id: 'organization',
    accessorFn: (row) => row.organization_name ?? undefined,
    header: 'Organization',
    sortFn: byText,
    cell: ({ row: { original } }) =>
      original.organization_id && (
        <RecordLink to="organizations" id={original.organization_id} className="">
          {original.organization_name}
        </RecordLink>
      ),
  },
  {
    id: 'contact',
    accessorFn: (row) => row.contact_name ?? undefined,
    header: 'Main contact',
    sortFn: byText,
    cell: ({ row: { original } }) =>
      original.contact_id && (
        <RecordLink to="contacts" id={original.contact_id} className="">
          {original.contact_name}
        </RecordLink>
      ),
  },
  {
    id: 'stage',
    accessorFn: (row) => STAGE_IDS.indexOf(row.stage),
    header: 'Stage',
    cell: ({ row }) => <StageBadge stage={row.original.stage} />,
  },
  { accessorKey: 'value_cents', header: 'Value', cell: ({ getValue }) => money(getValue()) },
  { accessorKey: 'probability', header: 'Probability', cell: ({ getValue }) => `${getValue()}%` },
  {
    accessorKey: 'close_date',
    header: 'Close date',
    sortFn: byText,
    cell: ({ row: { original } }) => (
      <span className="inline-flex items-center gap-2 whitespace-nowrap">
        {original.is_late && <LateLabel />}
        {formatDate(original.close_date)}
      </span>
    ),
  },
]

const numeric = ['value_cents', 'probability', 'close_date']
const searchable = (row: Deal) => [row.name, row.organization_name, row.contact_name, stageName(row.stage)]

export function DealsPage() {
  const query = useDeals()
  const { open, add, edit, remove, close } = useEditing<Deal>()
  return (
    <>
      <PageHeading title="Deals" />
      <AddAction what="deal" onClick={add} />
      <Ready queries={[query]}>
        {() => (
          <DataTable
            what="deal"
            rows={query.data!}
            columns={columns}
            numeric={numeric}
            searchable={searchable}
            sortedBy="close_date"
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
          />
        )}
      </Ready>
      {open?.form === 'add' && <DealForm onClose={close} />}
      {open?.form === 'edit' && <DealForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && <DeleteDeal record={open.record} onClose={close} />}
    </>
  )
}
