import type {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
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
