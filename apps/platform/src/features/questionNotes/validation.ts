import { questionNoteMaxLength } from '@inzpro/domain/modules/learning/question-note'
import { Schema } from 'effect'

export const questionNoteText = Schema.String.check(
  Schema.isMaxLength(questionNoteMaxLength, {
    message: `Notatka może mieć maksymalnie ${questionNoteMaxLength} znaków.`,
  }),
)
