import type { QuestionNote } from '@inzpro/api-contracts/modules/learning/responses'
import { formatDate } from '@inzpro/utils/date'
import type React from 'react'

type QuestionNoteExcerptProps = { note: QuestionNote }

export const QuestionNoteExcerpt: React.FC<QuestionNoteExcerptProps> = ({ note }) => (
  <div className="bg-muted/50 flex flex-col gap-1 rounded-xl p-3">
    <p className="line-clamp-3 text-sm whitespace-pre-line">{note.text}</p>
    {note.refersToEarlierWording && (
      <p className="text-muted-foreground text-xs">
        Pytanie zmieniło się od ostatniej edycji. Notatka może dotyczyć wcześniejszego brzmienia.
      </p>
    )}
    <p className="text-muted-foreground text-xs">
      Ostatnia zmiana: <time dateTime={note.updatedAt}>{formatDate(note.updatedAt)}</time>
    </p>
  </div>
)
