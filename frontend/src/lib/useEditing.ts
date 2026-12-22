import { useState } from 'react'

type Open<T> = { form: 'add' } | { form: 'edit' | 'delete'; record: T } | null

/** Which of a page's forms is open, if any. */
export function useEditing<T>() {
  const [open, setOpen] = useState<Open<T>>(null)
  return {
    open,
    add: () => setOpen({ form: 'add' }),
    edit: (record: T) => setOpen({ form: 'edit', record }),
    remove: (record: T) => setOpen({ form: 'delete', record }),
    close: () => setOpen(null),
  }
}
