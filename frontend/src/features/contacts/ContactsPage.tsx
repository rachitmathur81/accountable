import { useSearchParams } from 'react-router'
import { useContacts } from '../../api/queries'
import type { Contact, ContactStatus } from '../../api/types'
import { byText, DataTable, type Columns } from '../../components/DataTable'
import { EmailLink } from '../../components/EmailLink'
import { PageHeading } from '../../components/Layout'
import { RecordLink } from '../../components/links'
import { AddAction } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { StatusBadge } from '../../components/ui'
import { STATUS_NAME } from '../../lib/stages'
import { useEditing } from '../../lib/useEditing'
import { ContactForm, DeleteContact } from './dialogs'

const columns: Columns<Contact> = [
  {
    accessorKey: 'name',
    header: 'Name',
    sortFn: byText,
    cell: ({ row }) => (
      <RecordLink to="contacts" id={row.original.id}>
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
  { id: 'job_title', accessorFn: (row) => row.job_title ?? undefined, header: 'Job title', sortFn: byText },
  {
    id: 'email',
    accessorFn: (row) => row.email ?? undefined,
    header: 'Email',
    sortFn: byText,
    cell: ({ row: { original } }) =>
      original.email && <EmailLink email={original.email} className="hover:underline" />,
  },
  {
    id: 'phone',
    accessorFn: (row) => row.phone ?? undefined,
    header: 'Phone',
    sortFn: byText,
    cell: ({ getValue }) => <span className="num text-sm whitespace-nowrap">{getValue()}</span>,
  },
  {
    id: 'status',
    // In the order a contact moves through them.
    accessorFn: (row) => Object.keys(STATUS_NAME).indexOf(row.status),
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
]

const searchable = (row: Contact) => [row.name, row.organization_name, row.job_title, row.email, row.phone]

function StatusFilter({ chosen }: { chosen: string | null }) {
  const [, setParams] = useSearchParams()
  const choose = (status: string | null) =>
    setParams(
      (params) => {
        if (status) params.set('status', status)
        else params.delete('status')
        params.delete('page')
        return params
      },
      { replace: true },
    )
  return (
    <div role="group" aria-label="Status" className="flex gap-0.5 rounded-full bg-page p-1">
      {[[null, 'All'] as const, ...Object.entries(STATUS_NAME)].map(([status, name]) => (
        <button
          key={name}
          type="button"
          aria-pressed={chosen === status}
          onClick={() => choose(status)}
          className="rounded-full px-4 py-1.5 text-sm font-medium text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          {name}
        </button>
      ))}
    </div>
  )
}

export function ContactsPage() {
  const query = useContacts()
  const [params] = useSearchParams()
  const { open, add, edit, remove, close } = useEditing<Contact>()
  const asked = params.get('status') as ContactStatus | null
  const status = asked && asked in STATUS_NAME ? asked : null
  return (
    <>
      <PageHeading title="Contacts" />
      <AddAction what="contact" onClick={add} />
      <Ready queries={[query]}>
        {() => (
          <DataTable
            what="contact"
            rows={status ? query.data!.filter((contact) => contact.status === status) : query.data!}
            columns={columns}
            searchable={searchable}
            sortedBy="name"
            filter={<StatusFilter chosen={status} />}
            isFiltered={status !== null}
            onAdd={add}
            onEdit={edit}
            onDelete={remove}
          />
        )}
      </Ready>
      {open?.form === 'add' && <ContactForm onClose={close} />}
      {open?.form === 'edit' && <ContactForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && <DeleteContact record={open.record} onClose={close} />}
    </>
  )
}
