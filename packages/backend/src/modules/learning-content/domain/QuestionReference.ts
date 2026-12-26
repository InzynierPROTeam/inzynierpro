import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  excerptOmission,
  excerptUnit,
  QuestionReferenceKind,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { DocumentSection } from '~backend/modules/sources/public.js'

export const ReferenceExcerptItem = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(excerptUnit), section: DocumentSection }),
  Schema.Struct({ kind: Schema.Literal(excerptOmission), parentAddress: DocumentSectionAddress }),
])

export type ReferenceExcerptItem = typeof ReferenceExcerptItem.Type

export const ReferenceExcerpt = Schema.Struct({
  items: Schema.Array(ReferenceExcerptItem),
  includesSiblings: Schema.Boolean,
})

export type ReferenceExcerpt = typeof ReferenceExcerpt.Type

export const QuestionReference = Schema.Struct({
  documentCode: ReferenceDocumentCode,
  documentAbbreviation: Schema.NonEmptyString,
  documentTitle: Schema.NonEmptyString,
  address: Schema.OptionFromNullOr(DocumentSectionAddress),
  page: Schema.OptionFromNullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
  isLinked: Schema.Boolean,
  historicalEditionId: Schema.OptionFromNullOr(DocumentEditionId),
  excerpt: Schema.Option(ReferenceExcerpt),
})

export type QuestionReference = typeof QuestionReference.Type

export type CitedQuestionReference = Omit<QuestionReference, 'excerpt'> & {
  readonly siblingOrderedSections: ReadonlyArray<DocumentSection>
}
