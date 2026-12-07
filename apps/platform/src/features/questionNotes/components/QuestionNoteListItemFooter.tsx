import type { QuestionNote } from '@inzpro/api-contracts/modules/learning/responses'
import { Button } from '@inzpro/ui/components/button'
import { ItemFooter } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Pencil, Trash2 } from 'lucide-react'
import type React from 'react'

import { DeleteQuestionNoteDialog } from './DeleteQuestionNoteDialog'
import { QuestionDetailsNoteDialog } from './QuestionDetailsNoteDialog'

type QuestionNoteListItemFooterProps = {
  note: QuestionNote
  isWithdrawn: boolean
  isSaving: boolean
  onSave: (text: string) => Promise<{ readonly note: QuestionNote | null }>
}

export const QuestionNoteListItemFooter: React.FC<QuestionNoteListItemFooterProps> = ({
  note,
  isWithdrawn,
  isSaving,
  onSave,
}) => (
  <ItemFooter className="bg-background/60 flex-col items-stretch gap-2 rounded-xl p-3">
    <p className="line-clamp-3 text-sm whitespace-pre-line">{note.text}</p>
    {note.refersToEarlierWording && (
      <p className="text-muted-foreground text-xs">
        Pytanie zmieniło się od ostatniej edycji. Notatka może dotyczyć wcześniejszego brzmienia.
      </p>
    )}
    <div className="flex items-center justify-between gap-2">
      <LastChange note={note} />
      {isWithdrawn ? (
        <DeleteQuestionNoteDialog
          trigger={
            <Button
              variant="ghost"
              size="xs"
              className="relative z-10"
            >
              <Trash2 data-icon="inline-start" />
              Usuń<span className="sr-only"> notatkę</span>
            </Button>
          }
          isDeleting={isSaving}
          onDelete={() => onSave('')}
        />
      ) : (
        <QuestionDetailsNoteDialog
          trigger={
            <Button
              variant="ghost"
              size="xs"
              className="relative z-10"
            >
              <Pencil data-icon="inline-start" />
              Edytuj<span className="sr-only"> notatkę</span>
            </Button>
          }
          note={note}
          isSaving={isSaving}
          onSave={onSave}
        />
      )}
    </div>
  </ItemFooter>
)

type LastChangeProps = { note: QuestionNote }

const LastChange: React.FC<LastChangeProps> = ({ note }) => (
  <p className="text-muted-foreground text-xs">
    Ostatnia zmiana: <time dateTime={note.updatedAt}>{formatDate(note.updatedAt)}</time>
  </p>
)

export const QuestionNoteListItemFooterSkeleton = () => (
  <ItemFooter className="bg-background/60 flex-col items-stretch gap-2 rounded-xl p-3">
    <TextSkeleton
      size="sm"
      lines={2}
      className="max-w-md"
    />
    <div className="flex h-7 items-center justify-between gap-2">
      <TextSkeleton
        size="xs"
        className="w-40"
      />
      <TextSkeleton
        size="xs"
        className="w-16"
      />
    </div>
  </ItemFooter>
)
