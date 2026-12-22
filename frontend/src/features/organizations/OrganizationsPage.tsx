import { useOrganizations } from '../../api/queries'
import type { Organization } from '../../api/types'
import { byText, DataTable, type Columns } from '../../components/DataTable'
import { PageHeading } from '../../components/Layout'
import { RecordLink } from '../../components/links'
import { AddAction } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { money } from '../../lib/format'
import { useEditing } from '../../lib/useEditing'
import { DeleteOrganization, OrganizationForm } from './dialogs'

export const showWebsite = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

const columns: Columns<Organization> = [
  {
    accessorKey: 'name',
    header: 'Name',
    sortFn: byText,
    cell: ({ row }) => (
      <RecordLink to="organizations" id={row.original.id}>
        {row.original.name}
      </RecordLink>
    ),
  },
  {
    id: 'website',
    accessorFn: (row) => (row.website ? showWebsite(row.website) : undefined),
    header: 'Website',
    sortFn: byText,
    cell: ({ row, getValue }) =>
      row.original.website && (
        <a href={row.original.website} target="_blank" rel="noreferrer" className="text-cerulean-text hover:underline">
          {getValue()}
        </a>
      ),
  },
  { id: 'industry', accessorFn: (row) => row.industry ?? undefined, header: 'Industry', sortFn: byText },
  { accessorKey: 'contact_count', header: 'Contacts' },
  { accessorKey: 'open_deal_count', header: 'Open deals' },
  { accessorKey: 'open_value_cents', header: 'Open deal value', cell: ({ getValue }) => money(getValue()) },
]

const numeric = ['contact_count', 'open_deal_count', 'open_value_cents']
const searchable = (row: Organization) => [row.name, row.website, row.industry]

export function OrganizationsPage() {
  const query = useOrganizations()
  const { open, add, edit, remove, close } = useEditing<Organization>()
  return (
    <>
      <PageHeading title="Organizations" />
      <AddAction what="organization" onClick={add} />
      <Ready queries={[query]}>
        {() => (
          <DataTable
            what="organization"
            rows={query.data!}
            columns={columns}
            numeric={numeric}
            searchable={searchable}
            sortedBy="name"
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
          />
        )}
      </Ready>
      {open?.form === 'add' && <OrganizationForm onClose={close} />}
      {open?.form === 'edit' && <OrganizationForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && <DeleteOrganization record={open.record} onClose={close} />}
    </>
  )
}
