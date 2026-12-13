import type {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  expertVerification,
  QuestionDraftVersion,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

export type DraftReference = {
  readonly documentId: ReferenceDocumentId
  readonly address: Option.Option<DocumentSectionAddress>
  readonly page: Option.Option<DocumentPageNumber>
  readonly kind: QuestionReferenceKind
  readonly isCritical: boolean
}

export type ReferenceVerification = {
  readonly position: QuestionReferencePosition
  readonly editionId: DocumentEditionId
  readonly reasoning: string
}

export type EssentialReference = {
  readonly position: QuestionReferencePosition
  readonly currentEditionId: Option.Option<DocumentEditionId>
  readonly isCitedInCurrentEdition: boolean
  readonly isLocated: boolean
}

export type DraftVerification =
  | {
      readonly kind: typeof sourceVerification
      readonly references: ReadonlyArray<ReferenceVerification>
    }
  | { readonly kind: typeof expertVerification; readonly reasoning: string }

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
