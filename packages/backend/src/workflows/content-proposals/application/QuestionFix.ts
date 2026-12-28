import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Data } from 'effect'
import type {
  OralDraftContent,
  WrittenDraftContent,
} from '~backend/modules/learning-content/public.js'

export type QuestionFix = Data.TaggedEnum<{
  Written: {
    readonly questionId: WrittenQuestionId
    readonly readRevisionId: QuestionRevisionId
    readonly content: WrittenDraftContent
  }
  Oral: {
    readonly questionId: OralQuestionId
    readonly readRevisionId: OralRevisionId
    readonly content: OralDraftContent
  }
}>

export const QuestionFix = Data.taggedEnum<QuestionFix>()
