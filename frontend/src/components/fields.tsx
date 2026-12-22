import { useId, type ComponentProps, type ReactNode } from 'react'

const CONTROL =
  'w-full rounded-xl bg-page px-3.5 py-2.5 text-ink placeholder:text-muted disabled:text-muted aria-invalid:bg-raspberry-tint'

interface FieldProps {
  label: string
  error?: string
  hint?: string
  optional?: boolean
}

function Field({ label, error, hint, optional, children }: FieldProps & { children: (props: object) => ReactNode }) {
  const id = useId()
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children({ id, className: CONTROL, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-raspberry-text">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-[13.5px] text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export const TextField = ({ label, error, hint, optional, ...input }: FieldProps & ComponentProps<'input'>) => (
  <Field {...{ label, error, hint, optional }}>{(props) => <input autoComplete="off" {...props} {...input} />}</Field>
)

export const TextArea = ({ label, error, hint, optional, ...input }: FieldProps & ComponentProps<'textarea'>) => (
  <Field {...{ label, error, hint, optional }}>{(props) => <textarea rows={3} {...props} {...input} />}</Field>
)

export const SelectField = ({ label, error, hint, optional, ...input }: FieldProps & ComponentProps<'select'>) => (
  <Field {...{ label, error, hint, optional }}>{(props) => <select {...props} {...input} />}</Field>
)
