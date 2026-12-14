import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const RecalledQuestionSetId = Uuid.pipe(Schema.brand('RecalledQuestionSetId'))

export type RecalledQuestionSetId = typeof RecalledQuestionSetId.Type

export const minRecalledQuestionsPerSet = 1
export const maxRecalledQuestionsPerSet = 20

export const RecalledQuestionPosition = Schema.Int.check(
  Schema.isBetween({ minimum: 1, maximum: maxRecalledQuestionsPerSet }),
).pipe(Schema.brand('RecalledQuestionPosition'))

export type RecalledQuestionPosition = typeof RecalledQuestionPosition.Type

export const verbatimWording = 'verbatim'
export const meaningCertainWording = 'meaning_certain'
export const unsureWording = 'unsure'

export const wordingCertaintyValues = [
  verbatimWording,
  meaningCertainWording,
  unsureWording,
] as const

export const WordingCertainty = Schema.Literals(wordingCertaintyValues)

export type WordingCertainty = typeof WordingCertainty.Type

export const recalledQuestionTextMaxLength = 2000

export const RecalledQuestionText = Schema.String.check(
  Schema.isMaxLength(recalledQuestionTextMaxLength),
  Schema.isPattern(/\S/),
).pipe(Schema.brand('RecalledQuestionText'))

export type RecalledQuestionText = typeof RecalledQuestionText.Type

export const recalledQuestionNoteMaxLength = 1000

export const RecalledQuestionNote = Schema.String.check(
  Schema.isMaxLength(recalledQuestionNoteMaxLength),
  Schema.isPattern(/\S/),
).pipe(Schema.brand('RecalledQuestionNote'))

export type RecalledQuestionNote = typeof RecalledQuestionNote.Type
