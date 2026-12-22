import { ArrowRight, Mail, Pencil, Phone, StickyNote, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { useSave, useTimeline, type TimelineOwner } from '../api/queries'
import type { ActivityType, TimelineEntry } from '../api/types'
import { dateTimeInput, formatDate, formatMoment } from '../lib/format'
import { DeleteDialog } from './dialogs'
import { TextArea, TextField } from './fields'
import { RecordLink } from './links'
import { needed, RecordForm, showErrors, toBody } from './RecordForm'
import { Empty, Ready } from './states'
import { Button, IconButton, Panel } from './ui'

const TYPES: [ActivityType, string][] = [
  ['note', 'Note'],
  ['call', 'Call'],
  ['email', 'Email'],
]

const KINDS = {
  note: { Icon: StickyNote, look: 'bg-marigold-tint text-marigold-text' },
  call: { Icon: Phone, look: 'bg-cerulean-tint text-cerulean-text' },
  email: { Icon: Mail, look: 'bg-coral-tint text-coral-text' },
  stage: { Icon: ArrowRight, look: 'bg-green-tint text-green-text' },
}

export function KindIcon({ entry }: { entry: TimelineEntry }) {
  const kind = entry.type ?? 'stage'
  const { Icon, look } = KINDS[kind]
  const name = TYPES.find(([type]) => type === kind)?.[1] ?? 'Change of stage'
  return (
    <span role="img" aria-label={name} title={name} className={`grid size-[30px] shrink-0 place-items-center rounded-full ${look}`}>
      <Icon size={15} />
    </span>
  )
}

/** Marks a follow-up done or not done, with a way to undo it. */
export function useMarkDone() {
  const save = useSave('/activities')
  const mark = (entry: TimelineEntry, done: boolean, undoing = false) =>
    save.mutate(
      { id: entry.id, values: { done } },
      {
        onSuccess: () => {
          if (undoing) return
          toast.success(done ? 'Follow-up done' : 'Follow-up not done', {
            action: { label: 'Undo', onClick: () => mark(entry, !done, true) },
          })
        },
        onError: (error) => toast.error(error.message),
      },
    )
  return mark
}

export function DoneCheckbox({ entry }: { entry: TimelineEntry }) {
  const mark = useMarkDone()
  return (
    <input
      type="checkbox"
      aria-label={`Done: ${entry.description}`}
      checked={entry.follow_up_state === 'done'}
      onChange={(event) => mark(entry, event.target.checked)}
      className="size-[19px] shrink-0 accent-green-text"
    />
  )
}

interface ActivityValues {
  type: ActivityType
  description: string
  happened_at: string
  follow_up_date: string
}

const convert = {
  happened_at: (typed: string) => new Date(typed).toISOString(),
  follow_up_date: (typed: string) => typed || null,
}

function ActivityFields({ form, rows }: { form: UseFormReturn<ActivityValues>; rows: number }) {
  const { errors } = form.formState
  return (
    <>
      <fieldset className="flex w-fit gap-0.5 rounded-full bg-page p-1">
        <legend className="sr-only">Type</legend>
        {TYPES.map(([type, name]) => (
          <label
            key={type}
            className="cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium text-muted has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-cerulean"
          >
            <input type="radio" value={type} className="sr-only" {...form.register('type')} />
            {name}
          </label>
        ))}
      </fieldset>
      <TextArea label="What happened" rows={rows} error={errors.description?.message} {...form.register('description', needed)} />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          type="datetime-local"
          label="When"
          error={errors.happened_at?.message}
          {...form.register('happened_at', {
            validate: (typed) =>
              !typed ? 'Enter a date and time.' : new Date(typed) <= new Date() || "This can't be in the future. Use a follow-up date.",
          })}
        />
        <TextField type="date" label="Follow-up date" optional error={errors.follow_up_date?.message} {...form.register('follow_up_date')} />
      </div>
    </>
  )
}

const blank = (type: ActivityType = 'note'): ActivityValues => ({
  type,
  description: '',
  happened_at: dateTimeInput(),
  follow_up_date: '',
})

function LogActivity({ owner }: { owner: TimelineOwner }) {
  const form = useForm<ActivityValues>({ defaultValues: blank() })
  const save = useSave('/activities')
  const { dirtyFields } = form.formState

  const submit = form.handleSubmit((typed) => {
    const { happened_at, ...rest } = toBody(typed, convert, null)
    // Left alone, the time is when this is saved, not when the page was opened.
    const when = dirtyFields.happened_at ? { happened_at } : {}
    save.mutate(
      { values: { ...rest, ...when, ...owner } },
      {
        onSuccess: () => {
          toast.success('Activity logged')
          form.reset(blank(typed.type))
        },
        onError: (error) => showErrors(error, form),
      },
    )
  })

  return (
    <form
      onSubmit={submit}
      onFocus={() => !dirtyFields.happened_at && form.resetField('happened_at', { defaultValue: dateTimeInput() })}
      noValidate
      aria-label="Log an activity"
      className="mb-6 grid gap-4"
    >
      <ActivityFields form={form} rows={2} />
      <Button look="primary" type="submit" disabled={save.isPending} className="justify-self-start">
        Log activity
      </Button>
    </form>
  )
}

function EditActivity({ entry, onClose }: { entry: TimelineEntry; onClose: () => void }) {
  return (
    <RecordForm<ActivityValues>
      path="/activities"
      what="activity"
      id={entry.id}
      values={{
        type: entry.type!,
        description: entry.description,
        happened_at: dateTimeInput(new Date(entry.at)),
        follow_up_date: entry.follow_up_date ?? '',
      }}
      convert={convert}
      onClose={onClose}
    >
      {(form) => <ActivityFields form={form} rows={5} />}
    </RecordForm>
  )
}

const FOLLOW_UP = {
  overdue: ['Follow-up overdue', 'font-semibold text-raspberry-text'],
  today: ['Follow-up due today', 'font-semibold text-marigold-text'],
  upcoming: ['Follow-up', 'text-muted'],
  done: ['Follow-up done', 'text-muted'],
} as const

function FollowUp({ entry }: { entry: TimelineEntry }) {
  const [text, look] = FOLLOW_UP[entry.follow_up_state!]
  return (
    <div className={`mt-1.5 flex items-center gap-2 text-sm ${look}`}>
      <DoneCheckbox entry={entry} />
      {text}, <span className="num">{formatDate(entry.follow_up_date!)}</span>
    </div>
  )
}

interface EntryProps {
  entry: TimelineEntry
  about?: ReactNode
  onEdit: () => void
  onDelete: () => void
}

function Entry({ entry, about, onEdit, onDelete }: EntryProps) {
  return (
    <li className="group flex gap-3 py-2.5">
      <KindIcon entry={entry} />
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words whitespace-pre-line">{entry.description}</p>
        <p className="text-sm text-muted">
          <time dateTime={entry.at}>{formatMoment(entry.at)}</time>
          {about && <>, on {about}</>}
        </p>
        {entry.follow_up_state && <FollowUp entry={entry} />}
      </div>
      {entry.kind === 'activity' && (
        <div className="shrink-0">
          <IconButton label={`Edit activity: ${entry.description}`} onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton label={`Delete activity: ${entry.description}`} className="hover:text-raspberry-text" onClick={onDelete}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      )}
    </li>
  )
}

export function Timeline({ owner }: { owner: TimelineOwner }) {
  const query = useTimeline(owner)
  const [editing, setEditing] = useState<TimelineEntry | null>(null)
  const [deleting, setDeleting] = useState<TimelineEntry | null>(null)
  const onContact = 'contact_id' in owner
  return (
    <Panel title="Timeline">
      <LogActivity owner={owner} />
      <Ready queries={[query]}>
        {() =>
          query.data!.length ? (
            <ol aria-label="Timeline entries">
              {query.data!.map((entry) => (
                <Entry
                  key={`${entry.kind}-${entry.id}`}
                  entry={entry}
                  about={
                    onContact &&
                    entry.deal_id && (
                      <RecordLink to="deals" id={entry.deal_id} className="text-ink underline">
                        {entry.deal_name}
                      </RecordLink>
                    )
                  }
                  onEdit={() => setEditing(entry)}
                  onDelete={() => setDeleting(entry)}
                />
              ))}
            </ol>
          ) : (
            <Empty>Nothing has been logged yet.</Empty>
          )
        }
      </Ready>
      {editing && <EditActivity entry={editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDialog path="/activities" id={deleting.id} what="activity" onClose={() => setDeleting(null)}>
          <p className="break-words">{deleting.description}</p>
          {deleting.follow_up_state && <p>Its follow-up will be deleted too.</p>}
        </DeleteDialog>
      )}
    </Panel>
  )
}
