import type { Organization } from '../../api/types'
import { DeleteDialog } from '../../components/dialogs'
import { TextArea, TextField } from '../../components/fields'
import { needed, RecordForm } from '../../components/RecordForm'
import { plural } from '../../lib/format'

export function OrganizationForm({ record, onClose }: { record?: Organization; onClose: () => void }) {
  return (
    <RecordForm
      path="/organizations"
      what="organization"
      id={record?.id}
      values={{
        name: record?.name ?? '',
        website: record?.website ?? '',
        industry: record?.industry ?? '',
        notes: record?.notes ?? '',
      }}
      onClose={onClose}
    >
      {({ register, formState: { errors } }) => (
        <>
          <TextField label="Name" error={errors.name?.message} {...register('name', needed)} />
          <TextField label="Website" optional placeholder="example.com" error={errors.website?.message} {...register('website')} />
          <TextField label="Industry" optional error={errors.industry?.message} {...register('industry')} />
          <TextArea label="Notes" optional rows={5} error={errors.notes?.message} {...register('notes')} />
        </>
      )}
    </RecordForm>
  )
}

interface DeleteProps {
  record: Organization
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteOrganization({ record, ...rest }: DeleteProps) {
  const linked = [
    record.contact_count && plural(record.contact_count, 'contact'),
    record.deal_count && plural(record.deal_count, 'deal'),
  ].filter(Boolean)
  return (
    <DeleteDialog path="/organizations" what="organization" id={record.id} name={record.name} {...rest}>
      <p>
        {linked.length
          ? `It has ${linked.join(' and ')}. They'll be kept, with no organization.`
          : 'It has no contacts or deals.'}
      </p>
    </DeleteDialog>
  )
}
