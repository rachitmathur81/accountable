import { useNavigate, useParams } from 'react-router'
import { useContact, useDeals } from '../../api/queries'
import type { Contact } from '../../api/types'
import { Timeline } from '../../components/activities'
import { EmailLink } from '../../components/EmailLink'
import { PageHeading } from '../../components/Layout'
import { BackLink, Detail, RecordLink } from '../../components/links'
import { RecordActions } from '../../components/RecordActions'
import { Ready } from '../../components/states'
import { Panel, StatusBadge } from '../../components/ui'
import { useEditing } from '../../lib/useEditing'
import { DealList } from '../deals/DealList'
import { ContactForm, DeleteContact } from './dialogs'

export function ContactPage() {
  const id = Number(useParams().id)
  const contact = useContact(id)
  const deals = useDeals()
  return (
    <>
      <BackLink to="contacts" />
      <Ready queries={[contact, deals]}>
        {() => (
          <>
            <Heading record={contact.data!} />
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-start gap-5">
              <div className="grid gap-5">
                <Panel title="Details">
                  <Details record={contact.data!} />
                </Panel>
                <Panel title="Deals">
                  <DealList deals={deals.data!.filter((deal) => deal.contact_id === id)} empty="Not the main contact on any deal." />
                </Panel>
              </div>
              <Timeline key={id} owner={{ contact_id: id }} />
            </div>
          </>
        )}
      </Ready>
    </>
  )
}

function Heading({ record }: { record: Contact }) {
  const { open, edit, remove, close } = useEditing<Contact>()
  const navigate = useNavigate()
  return (
    <>
      <PageHeading title={record.name} note={<StatusBadge status={record.status} />}>
        <RecordActions onEdit={() => edit(record)} onDelete={() => remove(record)} />
      </PageHeading>
      {open?.form === 'edit' && <ContactForm record={open.record} onClose={close} />}
      {open?.form === 'delete' && (
        <DeleteContact record={open.record} onClose={close} onDeleted={() => navigate('/contacts', { replace: true })} />
      )}
    </>
  )
}

const Details = ({ record }: { record: Contact }) => (
  <dl className="grid gap-3.5">
    <Detail name="Organization">
      {record.organization_id && (
        <RecordLink to="organizations" id={record.organization_id} className="underline">
          {record.organization_name}
        </RecordLink>
      )}
    </Detail>
    <Detail name="Job title">{record.job_title}</Detail>
    <Detail name="Email">{record.email && <EmailLink email={record.email} className="underline" />}</Detail>
    <Detail name="Phone">{record.phone && <span className="num text-sm">{record.phone}</span>}</Detail>
  </dl>
)
