import type { QuestionNote } from '@inzpro/api-contracts/modules/learning/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { constVoid } from 'effect/Function'
import { Trash2 } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'

type DeleteQuestionNoteDialogProps = {
  trigger?: React.ReactElement
  isDeleting: boolean
  onDelete: () => Promise<{ readonly note: QuestionNote | null }>
}

export const DeleteQuestionNoteDialog: React.FC<DeleteQuestionNoteDialogProps> = ({
  trigger,
  isDeleting,
  onDelete,
}) => {
  const [open, setOpen] = useState(false)

  const deleteNote = () =>
    toast
      .promise(onDelete(), {
        loading: { title: 'Usuwanie notatki…' },
        success: { title: 'Notatka została usunięta.' },
        error: { title: 'Nie udało się usunąć notatki. Spróbuj ponownie.' },
      })
      .then(() => setOpen(false), constVoid)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          trigger ?? (
            <Button
              variant="outline"
              size="icon-md"
            >
              <Trash2 />
              <span className="sr-only">Usuń notatkę</span>
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Usunąć notatkę?</DialogTitle>
          <DialogDescription>
            Notatka zniknie z tego pytania na wszystkich Twoich ścieżkach. Tej operacji nie można
            cofnąć.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Anuluj</DialogClose>
          <Button
            variant="destructive"
            disabled={isDeleting}
            onClick={deleteNote}
          >
            Usuń notatkę
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
