import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

import type { DraftReference } from './question-draft.model.js'

export type WrittenDraftContent = {
  readonly body: string
  readonly answers: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
  readonly explanation: RichContent
  readonly references: ReadonlyArray<DraftReference>
}

export type NewWrittenQuestionDraft = WrittenDraftContent & {
  readonly documentId: ReferenceDocumentId
  readonly pathIds?: ReadonlyArray<QualificationPathId>
}

export type WrittenDraft = {
  readonly revisionId: QuestionRevisionId
  readonly version: QuestionDraftVersion
}

export type WrittenDraftRef = WrittenDraft & {
  readonly questionId: WrittenQuestionId
}

export type EditableWrittenQuestion = {
  readonly id: WrittenQuestionId
  readonly documentId: ReferenceDocumentId
  readonly currentRevisionId: QuestionRevisionId
  readonly published: boolean
  readonly withdrawn: boolean
  readonly draft: Option.Option<WrittenDraft & { readonly verified: boolean }>
}
