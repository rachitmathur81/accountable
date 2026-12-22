import { useNavigate, useParams } from 'react-router'
import { useContacts, useDeals, useOrganization } from '../../api/queries'
import type { Organization } from '../../api/types'
import { PageHeading } from '../../components/Layout'
import { BackLink, Detail, RecordLink } from '../../components/links'
import { RecordActions } from '../../components/RecordActions'
import { Empty, Ready } from '../../components/states'
import { Panel, StatusBadge } from '../../components/ui'
import { useEditing } from '../../lib/useEditing'
import { DealList } from '../deals/DealList'
import { DeleteOrganization, OrganizationForm } from './dialogs'
import { showWebsite } from './OrganizationsPage'

export function OrganizationPage() {
  const id = Number(useParams().id)
  const queries = [useOrganization(id), useContacts(), useDeals()] as const
  const [organization, contacts, deals] = queries
  return (
    <>
      <BackLink to="organizations" />
      <Ready queries={[...queries]}>
        {() => {
          const theirs = <T extends { organization_id: number | null }>(rows: T[]) =>
            rows.filter((row) => row.organization_id === id)
          const people = theirs(contacts.data!)
          return (
            <>
              <Heading record={organization.data!} />
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-5">
                <Panel title="Details">
                  <Details record={organization.data!} />
                </Panel>
                <div className="grid gap-5">
                  <Panel title="Contacts">
                    {people.length ? (
                      <ul>
                        {people.map((contact) => (
                          <li key={contact.id} className="flex items-center justify-between gap-4 py-2">
                            <div className="min-w-0">
                              <RecordLink to="contacts" id={contact.id}>
                                {contact.name}
                              </RecordLink>
                              {contact.job_title && <p className="text-sm text-muted">{contact.job_title}</p>}
                            </div>
                            <StatusBadge status={contact.status} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Empty>No contacts at this organization.</Empty>
                    )}
                  </Panel>
                  <Panel title="Deals">
                    <DealList deals={theirs(deals.data!)} empty="No deals with this organization." />
                  </Panel>
                </div>
              </div>
            </>
          )
        }}
      </Ready>
    </>
  )
}

function Heading({ record }: { record: Organization }) {
  const { open, edit, remove, close } = useEditing<Organization>()
  const navigate = useNavigate()
  return (
    <>
      <PageHeading title={record.name}>
        <RecordActions onEdit={() => edit(record)} onDelete={() => remove(record)} />
      </PageHeading>
      {open?.form === 'edit' && <OrganizationForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && (
        <DeleteOrganization record={open.record} onClose={close} onDeleted={() => navigate('/organizations', { replace: true })} />
      )}
    </>
  )
}

const Details = ({ record }: { record: Organization }) => (
  <dl className="grid gap-3.5">
    <Detail name="Website">
      {record.website && (
        <a href={record.website} target="_blank" rel="noreferrer" className="text-cerulean-text underline underline-offset-3">
          {showWebsite(record.website)}
        </a>
      )}
    </Detail>
    <Detail name="Industry">{record.industry}</Detail>
    <Detail name="Notes">{record.notes}</Detail>
  </dl>
)
