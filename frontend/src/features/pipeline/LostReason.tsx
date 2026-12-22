import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { useReturnFocus } from '../../components/dialogs'
import { TextField } from '../../components/fields'
import { Button } from '../../components/ui'

interface LostReasonProps {
  name: string
  onSave: (reason: string) => void
  onClose: () => void
}

/** Asked after a card is dropped on Lost. The move is already saved. */
export function LostReason({ name, onSave, onClose }: LostReasonProps) {
  const [reason, setReason] = useState('')
  const returnFocus = useReturnFocus()
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-ink/35" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
          className="fixed top-1/2 left-1/2 z-30 w-[440px] -translate-1/2 rounded-[20px] bg-white p-6 shadow-[0_18px_50px_rgb(7_59_76/0.25)]"
        >
          <Dialog.Title className="mb-4 text-xl break-words">Why was {name} lost?</Dialog.Title>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (reason.trim()) onSave(reason)
              onClose()
            }}
          >
            <TextField label="Reason" optional maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} />
            <div className="mt-6 flex justify-end gap-2">
              <Button look="soft" onClick={onClose}>
                Skip
              </Button>
              <Button look="primary" type="submit">
                Save reason
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
