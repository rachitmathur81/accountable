import type { ReactNode } from 'react'
import { useForm, type DefaultValues, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '../api/client'
import { useSave, type RecordPath } from '../api/queries'
import { SidePanel } from './dialogs'
import { Button } from './ui'

/** Turns what was typed into what the API takes, for the fields that aren't plain text. */
export type Converters<V> = { [K in keyof V]?: (typed: string) => unknown }

export const toId = (typed: string) => (typed ? Number(typed) : null)

/** The values to send: everything for a new record, or only what was edited. */
export function toBody<V extends FieldValues>(
  values: V,
  convert: Converters<V>,
  edited: Partial<Record<string, unknown>> | null,
) {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([name]) => !edited || edited[name])
      .map(([name, typed]) => [name, convert[name] ? convert[name](typed) : typed]),
  )
}

/** Puts the server's messages beside their fields. Anything else is shown as a brief message. */
export function showErrors<V extends FieldValues>(error: Error, form: UseFormReturn<V>) {
  const fields = error instanceof ApiError ? Object.entries(error.fields) : []
  const known = fields.filter(([name]) => name in form.getValues())
  known.forEach(([name, message], i) => form.setError(name as Path<V>, { message }, { shouldFocus: i === 0 }))
  if (!known.length) toast.error(fields[0]?.[1] ?? error.message)
}

interface RecordFormProps<V extends FieldValues> {
  path: RecordPath
  /** What it is: "contact" */
  what: string
  /** The record to edit. Leave it out to add one. */
  id?: number
  values: DefaultValues<V>
  convert?: Converters<V>
  onClose: () => void
  children: (form: UseFormReturn<V>) => ReactNode
}

export function RecordForm<V extends FieldValues>({
  path, what, id, values, convert = {}, onClose, children,
}: RecordFormProps<V>) {
  const form = useForm<V>({ defaultValues: values })
  const save = useSave(path)
  const { dirtyFields, isDirty } = form.formState
  const adding = id === undefined

  const submit = form.handleSubmit((typed) => {
    if (!adding && !isDirty) return onClose()
    save.mutate(
      { id, values: toBody(typed, convert, adding ? null : dirtyFields) },
      {
        onSuccess: () => {
          toast.success(`${what[0].toUpperCase()}${what.slice(1)} ${adding ? 'added' : 'saved'}`)
          onClose()
        },
        onError: (error) => showErrors(error, form),
      },
    )
  })

  return (
    <SidePanel title={`${adding ? 'Add' : 'Edit'} ${what}`} unsaved={isDirty} onClose={onClose}>
      {(close) => (
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="grid flex-1 content-start gap-4 overflow-y-auto px-6 py-3">{children(form)}</div>
          <div className="flex justify-end gap-2 px-6 pt-3 pb-5">
            <Button look="soft" onClick={close}>
              Cancel
            </Button>
            <Button look="primary" type="submit" disabled={save.isPending}>
              {adding ? `Add ${what}` : 'Save changes'}
            </Button>
          </div>
        </form>
      )}
    </SidePanel>
  )
}

export const needed = { validate: (typed: string) => typed.trim() !== '' || 'This is needed.' }
