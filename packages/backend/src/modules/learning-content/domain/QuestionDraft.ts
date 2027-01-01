import { type DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  type DocumentEditionId,
  type DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { type DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  type OralCategoryPosition,
  type OralQuestionId,
  type OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralSubcategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { type OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  QuestionDifficulty,
  PathImportance,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  type expertVerification,
  type sourceVerification,
  type QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  type QuestionReferenceKind,
  type QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { type ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { type RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import {
  type QuestionRevisionId,
  type WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { type RichContent } from '@inzpro/rich-content/rich-content'
import { type Option, Schema } from 'effect'

import type { QuestionLifecycle } from './QuestionLifecycle.js'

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
  readonly verifiedEditionId: Option.Option<DocumentEditionId>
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
  readonly classification?: WrittenClassification | null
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

export type OralDraftContent = {
  readonly classification?: OralClassification | null
  readonly expansion?: RichContent | null
  readonly body: RichContent
  readonly answer: RichContent
  readonly references: ReadonlyArray<DraftReference>
}

export type NewOralQuestionDraft = OralDraftContent & {
  readonly categoryId: OralQuestionCategoryId
  readonly subcategoryId?: OralSubcategoryId | undefined
  readonly pathIds?: ReadonlyArray<QualificationPathId>
}

export type OralDraft = {
  readonly revisionId: OralRevisionId
  readonly version: QuestionDraftVersion
}

export type OralDraftRef = OralDraft & {
  readonly questionId: OralQuestionId
}

export type NewOralRegionalLink = {
  readonly questionId: OralQuestionId
  readonly districtChamberId: DistrictChamberId
  readonly examSessionId?: Option.Option<ExamSessionId>
  readonly recalledSetId: Option.Option<RecalledQuestionSetId>
  readonly sourceKind: Option.Option<RegionalSourceKind>
}

export type EditableWrittenQuestion = QuestionLifecycle<QuestionRevisionId> & {
  readonly id: WrittenQuestionId
  readonly documentId: ReferenceDocumentId
}

export type EditableOralQuestion = QuestionLifecycle<OralRevisionId> & {
  readonly id: OralQuestionId
  readonly categoryId: OralQuestionCategoryId
  readonly position: OralCategoryPosition
}

export const WrittenClassification = Schema.Struct({
  difficulty: Schema.OptionFromNullOr(QuestionDifficulty),
  importance: Schema.Array(
    Schema.Struct({ pathId: QualificationPathId, importance: PathImportance }),
  ).check(
    Schema.makeFilter(
      entries => new Set(entries.map(entry => entry.pathId)).size === entries.length,
    ),
  ),
})

export type WrittenClassification = typeof WrittenClassification.Type

export const OralClassification = Schema.Struct({
  ...WrittenClassification.fields,
  drawing: Schema.OptionFromNullOr(Schema.Boolean),
  calculation: Schema.OptionFromNullOr(Schema.Boolean),
  experience: Schema.OptionFromNullOr(Schema.Boolean),
})

export type OralClassification = typeof OralClassification.Type
