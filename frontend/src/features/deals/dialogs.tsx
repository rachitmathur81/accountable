import type { UseFormReturn } from 'react-hook-form'
import { useContacts, useOrganizations, useStages } from '../../api/queries'
import type { Contact, Deal, Organization, Stage, StageId } from '../../api/types'
import { DeleteDialog } from '../../components/dialogs'
import { SelectField, TextField } from '../../components/fields'
import { needed, RecordForm, toId } from '../../components/RecordForm'
import { localDate, moneyInput, parseMoney, plural } from '../../lib/format'
import { previewStage } from '../../lib/stages'

export interface DealValues {
  name: string
  organization_id: string
  contact_id: string
  stage: StageId
  value_cents: string
  probability: string
  close_date: string
  lost_reason: string
}

const convert = {
  organization_id: toId,
  contact_id: toId,
  value_cents: parseMoney,
  probability: Number,
}

interface DealFormProps {
  record?: Deal
  /** For a new deal, the stage to start at. */
  stage?: StageId
  onClose: () => void
}

export function DealForm({ record, stage = 'new', onClose }: DealFormProps) {
  const stages = useStages().data
  const organizations = useOrganizations().data
  const contacts = useContacts().data
  if (!stages || !organizations || !contacts) return null

  const usual = stages.find((s) => s.id === stage)!
  return (
    <RecordForm<DealValues>
      path="/deals"
      what="deal"
      id={record?.id}
      values={{
        name: record?.name ?? '',
        organization_id: String(record?.organization_id ?? ''),
        contact_id: String(record?.contact_id ?? ''),
        stage: record?.stage ?? stage,
        value_cents: record ? moneyInput(record.value_cents) : '',
        probability: String(record?.probability ?? usual.probability),
        close_date: record?.close_date ?? (usual.is_open ? '' : localDate()),
        lost_reason: record?.lost_reason ?? '',
      }}
      convert={convert}
      onClose={onClose}
    >
      {(form) => <DealFields {...{ form, record, stages, organizations, contacts }} />}
    </RecordForm>
  )
}

interface DealFieldsProps {
  form: UseFormReturn<DealValues>
  record?: Deal
  stages: Stage[]
  organizations: Organization[]
  contacts: Contact[]
}

function DealFields({ form, record, stages, organizations, contacts }: DealFieldsProps) {
  const { register, setValue, getValues, resetField, watch, formState } = form
  const { errors, dirtyFields } = formState
  const stage = stages.find((s) => s.id === watch('stage'))!

  /** Shows what the new stage does to the probability and close date, unless they've been typed. */
  const showStage = (to: Stage) => {
    const after = record
      ? previewStage(record, to, stages.find((s) => s.id === record.stage)!, localDate())
      : { probability: to.probability, close_date: to.is_open ? '' : localDate() }
    // Resetting makes these the values to compare with, so they're only sent if edited after this.
    if (!to.is_open || !dirtyFields.probability) {
      resetField('probability', { defaultValue: String(after.probability) })
    }
    if (!dirtyFields.close_date) resetField('close_date', { defaultValue: after.close_date })
  }

  const fillOrganization = (contactId: string) => {
    const theirs = contacts.find((contact) => String(contact.id) === contactId)?.organization_id
    if (theirs && !getValues('organization_id')) setValue('organization_id', String(theirs), { shouldDirty: true })
  }

  return (
    <>
      <TextField label="Name" error={errors.name?.message} {...register('name', needed)} />
      <SelectField
        label="Main contact"
        optional
        error={errors.contact_id?.message}
        {...register('contact_id', { onChange: (event) => fillOrganization(event.target.value) })}
      >
        <option value="">None</option>
        {contacts.map((contact) => (
          <option key={contact.id} value={contact.id}>
            {contact.organization_name ? `${contact.name}, ${contact.organization_name}` : contact.name}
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
      <TextField
        label="Value in US dollars"
        inputMode="decimal"
        placeholder="25,000"
        error={errors.value_cents?.message}
        {...register('value_cents', {
          validate: (typed) =>
            typed.trim() === '' ? 'This is needed.' : parseMoney(typed) !== undefined || 'Enter an amount like 25,000 or 1,250.50.',
        })}
      />
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Stage"
          error={errors.stage?.message}
          {...register('stage', { onChange: (event) => showStage(stages.find((s) => s.id === event.target.value)!) })}
        >
          {stages.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Probability, %"
          inputMode="numeric"
          readOnly={!stage.is_open}
          hint={stage.is_open ? undefined : `Always ${stage.probability}% for ${stage.name}`}
          error={errors.probability?.message}
          {...register('probability', {
            validate: (typed) => (/^\d{1,3}$/.test(typed.trim()) && Number(typed) <= 100) || 'Enter a whole number from 0 to 100.',
          })}
        />
      </div>
      <TextField
        type="date"
        label={stage.is_open ? 'Expected close date' : 'Close date'}
        error={errors.close_date?.message}
        {...register('close_date', { required: 'Enter a date.' })}
      />
      {stage.id === 'lost' && (
        <TextField label="Reason it was lost" optional maxLength={200} error={errors.lost_reason?.message} {...register('lost_reason')} />
      )}
    </>
  )
}

interface DeleteProps {
  record: Deal
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteDeal({ record, ...rest }: DeleteProps) {
  const kept = [record.organization_id && 'organization', record.contact_id && 'main contact'].filter(Boolean)
  return (
    <DeleteDialog path="/deals" what="deal" id={record.id} name={record.name} {...rest}>
      <p>
        {record.activity_count
          ? `Its stage history and ${plural(record.activity_count, 'activity', 'activities')} will be deleted.`
          : 'Its stage history will be deleted. It has no activities.'}
      </p>
      {kept.length > 0 && <p>Its {kept.join(' and ')} will be kept.</p>}
    </DeleteDialog>
  )
}
