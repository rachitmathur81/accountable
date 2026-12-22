import { Pencil, Plus, Trash2 } from 'lucide-react'
import { MainAction } from './Layout'
import { Button } from './ui'

/** The add button in the top bar. */
export const AddAction = ({ what, onClick }: { what: string; onClick: () => void }) => (
  <MainAction>
    <Button look="primary" onClick={onClick}>
      <Plus size={18} aria-hidden />
      Add {what}
    </Button>
  </MainAction>
)

/** Edit and delete, on a record's page. */
export const RecordActions = ({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) => (
  <div className="flex shrink-0 gap-2">
    <Button onClick={onEdit}>
      <Pencil size={16} aria-hidden />
      Edit
    </Button>
    <Button onClick={onDelete}>
      <Trash2 size={16} aria-hidden />
      Delete
    </Button>
  </div>
)
