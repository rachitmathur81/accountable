import { useOrganizations } from '../../api/queries'
import type { Contact } from '../../api/types'
import { DeleteDialog } from '../../components/dialogs'
import { SelectField, TextField } from '../../components/fields'
import { needed, RecordForm, toId } from '../../components/RecordForm'
import { plural } from '../../lib/format'
import { STATUS_NAME } from '../../lib/stages'

const convert = { organization_id: toId }

export function ContactForm({ record, onClose }: { record?: Contact; onClose: () => void }) {
  const organizations = useOrganizations().data
  // The form's choices have to be there before it can show which one is chosen.
  if (!organizations) return null
  return (
    <RecordForm
      path="/contacts"
      what="contact"
      id={record?.id}
      values={{
        name: record?.name ?? '',
        status: record?.status ?? 'lead',
        organization_id: String(record?.organization_id ?? ''),
        job_title: record?.job_title ?? '',
        email: record?.email ?? '',
        phone: record?.phone ?? '',
      }}
      convert={convert}
      onClose={onClose}
    >
      {({ register, formState: { errors } }) => (
        <>
          <TextField label="Name" error={errors.name?.message} {...register('name', needed)} />
          <SelectField label="Status" error={errors.status?.message} {...register('status')}>
            {Object.entries(STATUS_NAME).map(([status, name]) => (
              <option key={status} value={status}>
                {name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Organization" optional error={errors.organization_id?.message} {...register('organization_id')}>
            <option value="">None</option>
            {organizations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
          <TextField label="Job title" optional error={errors.job_title?.message} {...register('job_title')} />
          <TextField label="Email" optional type="email" placeholder="name@example.com" error={errors.email?.message} {...register('email')} />
          <TextField label="Phone" optional type="tel" error={errors.phone?.message} {...register('phone')} />
        </>
      )}
    </RecordForm>
  )
}

interface DeleteProps {
  record: Contact
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteContact({ record, ...rest }: DeleteProps) {
  return (
    <DeleteDialog path="/contacts" what="contact" id={record.id} name={record.name} {...rest}>
      {record.deal_count > 0 && (
        <p>
          {`They're the main contact on ${plural(record.deal_count, 'deal')}. `}
          {record.deal_count === 1 ? 'The deal' : 'The deals'} will be kept, with no main contact.
        </p>
      )}
      <p>
        {record.activity_count
          ? `${plural(record.activity_count, 'activity', 'activities')} logged on this contact will be deleted.`
          : 'No activities are logged on this contact.'}
      </p>
    </DeleteDialog>
  )
}
