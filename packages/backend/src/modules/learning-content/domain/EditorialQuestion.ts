import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

export type EditorialSearch = { readonly search: string }

export type EditorialQuestion = { id: Uuid; type: QuestionContentRevisionKind; name: string }

export type EditorialPreview = {
  revisionId: Uuid
  questionId: Uuid
  type: QuestionContentRevisionKind
  questionText: string
  current: boolean
  oralBody: Option.Option<AnyRichContent>
  solution: AnyRichContent
  answers: ReadonlyArray<{ text: string; correct: boolean }>
}
