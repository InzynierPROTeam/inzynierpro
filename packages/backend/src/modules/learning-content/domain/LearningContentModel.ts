import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { DocumentPageNumber } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
  hasValidKnowledgeCheckOptions,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { writtenAnswerCount } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferenceKind } from '@inzpro/domain/modules/learning-content/question-reference'
import { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'

export const NewQuestionReference = Schema.Struct({
  documentId: ReferenceDocumentId,
  address: Schema.OptionFromNullOr(DocumentSectionAddress),
  page: Schema.OptionFromNullOr(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
}).check(
  Schema.makeFilter(
    reference => Option.isNone(reference.address) || Option.isNone(reference.page),
    {
      message: 'A reference points at a unit address or at a PDF page, not both.',
    },
  ),
)

export type NewQuestionReference = typeof NewQuestionReference.Type

const NewQuestionAnswer = Schema.Struct({
  id: QuestionAnswerId,
  questionRevisionId: QuestionRevisionId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
})

const hasValidAnswers = (revision: {
  readonly revisionId: QuestionRevisionId
  readonly answers: ReadonlyArray<typeof NewQuestionAnswer.Type>
}) =>
  new Set(revision.answers.map(answer => answer.id)).size === writtenAnswerCount &&
  revision.answers.filter(answer => answer.isCorrect).length === 1 &&
  revision.answers.every(answer => answer.questionRevisionId === revision.revisionId)

const validAnswersMessage =
  'A question needs three distinct answers for its revision, with exactly one correct answer.'

export const NewQuestion = Schema.Struct({
  id: WrittenQuestionId,
  revisionId: QuestionRevisionId,
  documentId: ReferenceDocumentId,
  qualificationPathId: QualificationPathId,
  body: Schema.NonEmptyString,
  answers: Schema.Array(NewQuestionAnswer).check(
    Schema.isMinLength(writtenAnswerCount),
    Schema.isMaxLength(writtenAnswerCount),
  ),
  explanation: RichContent,
  references: Schema.Array(NewQuestionReference),
  published: Schema.Boolean,
}).check(Schema.makeFilter(hasValidAnswers, { message: validAnswersMessage }))

export type NewQuestion = typeof NewQuestion.Type

export const NewQuestionRevision = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
  changeKind: RevisionChangeKind,
  body: Schema.NonEmptyString,
  answers: Schema.Array(NewQuestionAnswer).check(
    Schema.isMinLength(writtenAnswerCount),
    Schema.isMaxLength(writtenAnswerCount),
  ),
  explanation: RichContent,
  references: Schema.Array(NewQuestionReference),
}).check(Schema.makeFilter(hasValidAnswers, { message: validAnswersMessage }))

export type NewQuestionRevision = typeof NewQuestionRevision.Type

export const QuestionRevisionWithdrawal = Schema.Struct({
  revisionId: QuestionRevisionId,
  reason: Schema.NonEmptyString,
})

export type QuestionRevisionWithdrawal = typeof QuestionRevisionWithdrawal.Type

export const OralQuestionCategory = Schema.Struct({
  id: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
})

export type OralQuestionCategory = typeof OralQuestionCategory.Type

export const NewOralQuestion = Schema.Struct({
  id: OralQuestionId,
  revisionId: OralRevisionId,
  categoryId: OralQuestionCategoryId,
  position: OralCategoryPosition,
  qualificationPathId: QualificationPathId,
  body: RichContent,
  answer: RichContent,
  references: Schema.Array(NewQuestionReference),
  published: Schema.Boolean,
})

export type NewOralQuestion = typeof NewOralQuestion.Type

export type OralQuestionAssignment = Pick<NewOralQuestion, 'id' | 'categoryId'>

export const RegionalQuestionLink = Schema.Struct({
  questionId: OralQuestionId,
  districtChamberId: DistrictChamberId,
  sourceKind: RegionalSourceKind,
  recordedAt: DateTimeUtc,
})

export type RegionalQuestionLink = typeof RegionalQuestionLink.Type

export const OralDraftEdit = Schema.Struct({
  revisionId: OralRevisionId,
  body: RichContent,
  answer: RichContent,
})

export type OralDraftEdit = typeof OralDraftEdit.Type

export const NewOralRevision = Schema.Struct({
  questionId: OralQuestionId,
  revisionId: OralRevisionId,
  changeKind: RevisionChangeKind,
  body: RichContent,
  answer: RichContent,
  references: Schema.Array(NewQuestionReference),
})

export type NewOralRevision = typeof NewOralRevision.Type

export const OralRevisionWithdrawal = Schema.Struct({
  revisionId: OralRevisionId,
  reason: Schema.NonEmptyString,
})

export type OralRevisionWithdrawal = typeof OralRevisionWithdrawal.Type

const NewKnowledgeCheckOption = Schema.Struct({
  id: OralKnowledgeCheckOptionId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
})

const hasValidOptions = (check: {
  readonly format: KnowledgeCheckFormat
  readonly options: ReadonlyArray<typeof NewKnowledgeCheckOption.Type>
}) =>
  new Set(check.options.map(option => option.id)).size === check.options.length &&
  hasValidKnowledgeCheckOptions(check.format, check.options)

export const NewOralKnowledgeCheck = Schema.Struct({
  id: OralKnowledgeCheckId,
  revisionId: OralKnowledgeCheckRevisionId,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  options: Schema.Array(NewKnowledgeCheckOption),
  explanation: RichContent,
  published: Schema.Boolean,
}).check(
  Schema.makeFilter(hasValidOptions, {
    message:
      'A knowledge check needs distinct options: single choice has three with exactly one correct, true/false two with exactly one correct and multiple choice four with at least one correct.',
  }),
)

export type NewOralKnowledgeCheck = typeof NewOralKnowledgeCheck.Type
