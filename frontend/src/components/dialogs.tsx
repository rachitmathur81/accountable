import { X } from 'lucide-react'
import { AlertDialog, Dialog } from 'radix-ui'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useDelete, type RecordPath } from '../api/queries'
import { Button, IconButton } from './ui'

const OVERLAY = 'fixed inset-0 z-20 bg-ink/35'

/** Puts the keyboard back where it was when a dialog opened. */
export function useReturnFocus() {
  const [opener] = useState(() => document.activeElement)
  return (event: Event) => {
    event.preventDefault()
    if (opener instanceof HTMLElement) opener.focus()
  }
}

interface ConfirmProps {
  title: string
  children: ReactNode
  confirm: string
  cancel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function Confirm({ title, children, confirm, cancel = 'Cancel', busy, onConfirm, onCancel }: ConfirmProps) {
  const returnFocus = useReturnFocus()
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={OVERLAY} />
        <AlertDialog.Content
          onCloseAutoFocus={returnFocus}
          className="fixed top-1/2 left-1/2 z-30 w-[440px] -translate-1/2 rounded-[20px] bg-white p-6 shadow-[0_18px_50px_rgb(7_59_76/0.25)]"
        >
          <AlertDialog.Title className="text-xl break-words">{title}</AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 grid gap-2 text-muted">{children}</div>
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button look="soft">{cancel}</Button>
            </AlertDialog.Cancel>
            <Button look="danger" disabled={busy} onClick={onConfirm}>
              {confirm}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

interface DeleteDialogProps {
  path: RecordPath
  id: number
  /** What it is: "contact" */
  what: string
  name?: string
  /** What will happen to the records linked to it. */
  children: ReactNode
  onClose: () => void
  onDeleted?: () => void
}

export function DeleteDialog({ path, id, what, name, children, onClose, onDeleted }: DeleteDialogProps) {
  const remove = useDelete(path)
  return (
    <Confirm
      title={name ? `Delete ${name}?` : `Delete this ${what}?`}
      confirm={`Delete ${what}`}
      busy={remove.isPending}
      onCancel={onClose}
      onConfirm={() =>
        remove.mutate(id, {
          onSuccess: () => {
            toast.success(`${what[0].toUpperCase()}${what.slice(1)} deleted`)
            onClose()
            onDeleted?.()
          },
          onError: (error) => toast.error(error.message),
        })
      }
    >
      {children}
    </Confirm>
  )
}

interface SidePanelProps {
  title: string
  /** Asks before closing if there are changes that haven't been saved. */
  unsaved: boolean
  onClose: () => void
  children: (close: () => void) => ReactNode
}

export function SidePanel({ title, unsaved, onClose, children }: SidePanelProps) {
  const returnFocus = useReturnFocus()
  const [asking, setAsking] = useState(false)
  const close = () => (unsaved ? setAsking(true) : onClose())
  return (
    <Dialog.Root open onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className={OVERLAY} />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
          className="fixed inset-y-3 right-3 z-20 flex w-[460px] animate-[slide-in_160ms_ease-out] flex-col rounded-[24px] bg-white shadow-[0_18px_50px_rgb(7_59_76/0.25)]"
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-2">
            <Dialog.Title className="text-xl">{title}</Dialog.Title>
            <IconButton label="Close" onClick={close}>
              <X size={18} />
            </IconButton>
          </div>
          {children(close)}
        </Dialog.Content>
      </Dialog.Portal>
      {asking && (
        <Confirm
          title="Discard your changes?"
          confirm="Discard changes"
          cancel="Keep editing"
          onConfirm={onClose}
          onCancel={() => setAsking(false)}
        >
          What you typed hasn't been saved.
        </Confirm>
      )}
    </Dialog.Root>
  )
}
