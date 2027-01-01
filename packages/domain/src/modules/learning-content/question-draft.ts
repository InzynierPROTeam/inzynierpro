import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const writtenAnswerCount = 3
export const maximumQuestionBodyLength = 2000
export const maximumQuestionAnswerLength = 1000
export const maximumQuestionSearchLength = 200
export const maximumVerificationReasoningLength = 2000
export const maximumWithdrawalReasonLength = 1000

const questionText = (maximumLength: number) =>
  Schema.String.check(Schema.isTrimmed(), Schema.isNonEmpty(), Schema.isMaxLength(maximumLength))

export const QuestionPathCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('QuestionPathCount'),
)

export type QuestionPathCount = typeof QuestionPathCount.Type

export const LearnerAnswerCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('LearnerAnswerCount'),
)

export type LearnerAnswerCount = typeof LearnerAnswerCount.Type

export const QuestionBodyText = questionText(maximumQuestionBodyLength)

export const QuestionAnswerText = questionText(maximumQuestionAnswerLength)

export const VerificationReasoning = questionText(maximumVerificationReasoningLength)

export const WithdrawalReason = questionText(maximumWithdrawalReasonLength)

export const sourceVerification = 'sources'
export const expertVerification = 'expert'

export const QuestionDraftVersion = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('QuestionDraftVersion'),
)

export type QuestionDraftVersion = typeof QuestionDraftVersion.Type

export const manualQuestionOrigin = 'manual'
export const recalledQuestionOrigin = 'recalled'
export const mcpQuestionOrigin = 'mcp'

export const questionOriginValues = [
  manualQuestionOrigin,
  recalledQuestionOrigin,
  mcpQuestionOrigin,
] as const

export const QuestionOrigin = Schema.Literals(questionOriginValues)

export type QuestionOrigin = typeof QuestionOrigin.Type

export const unpublishedQuestionState = 'unpublished'
export const publishedQuestionState = 'published'
export const withdrawnQuestionState = 'withdrawn'

export const questionStateValues = [
  unpublishedQuestionState,
  publishedQuestionState,
  withdrawnQuestionState,
] as const

export const QuestionState = Schema.Literals(questionStateValues)

export type QuestionState = typeof QuestionState.Type

export const noQuestionDraft = 'none'
export const unverifiedQuestionDraft = 'unverified'
export const verifiedQuestionDraft = 'verified'

export const questionDraftStateValues = [
  noQuestionDraft,
  unverifiedQuestionDraft,
  verifiedQuestionDraft,
] as const

export const QuestionDraftState = Schema.Literals(questionDraftStateValues)

export type QuestionDraftState = typeof QuestionDraftState.Type

export const draftQuestionFilter = 'draft'
export const verifiedQuestionFilter = 'verified'

export const questionStateFilterValues = [
  draftQuestionFilter,
  verifiedQuestionFilter,
  publishedQuestionState,
  withdrawnQuestionState,
] as const

export const QuestionStateFilter = Schema.Literals(questionStateFilterValues)

export type QuestionStateFilter = typeof QuestionStateFilter.Type

export const questionUpdatedAtColumn = 'updatedAt'
export const questionBodyColumn = 'body'
export const questionDocumentColumn = 'document'

export const questionSortColumns = [
  questionUpdatedAtColumn,
  questionBodyColumn,
  questionDocumentColumn,
] as const

export const QuestionSortColumn = Schema.Literals(questionSortColumns)

export type QuestionSortColumn = typeof QuestionSortColumn.Type

export const withOpenWorkItems = 'with'
export const withoutOpenWorkItems = 'without'
export const openWorkItemFilterValues = [withOpenWorkItems, withoutOpenWorkItems] as const

export const OpenWorkItemFilter = Schema.Literals(openWorkItemFilterValues)

export type OpenWorkItemFilter = typeof OpenWorkItemFilter.Type

export const addedPathChange = 'added'
export const removedPathChange = 'removed'
export const questionPathChangeValues = [addedPathChange, removedPathChange] as const

export const QuestionPathChange = Schema.Literals(questionPathChangeValues)

export type QuestionPathChange = typeof QuestionPathChange.Type

export const QuestionPathChangeId = Uuid.pipe(Schema.brand('QuestionPathChangeId'))

export type QuestionPathChangeId = typeof QuestionPathChangeId.Type

type WrittenAnswerDraft = { readonly text: string; readonly isCorrect: boolean }

export const hasDistinctAnswers = (answers: ReadonlyArray<Pick<WrittenAnswerDraft, 'text'>>) =>
  new Set(answers.map(answer => answer.text.trim())).size === answers.length

export const hasSingleCorrectAnswer = (answers: ReadonlyArray<WrittenAnswerDraft>) =>
  answers.filter(answer => answer.isCorrect).length === 1

export const coreImportance = 'core'
export const standardImportance = 'standard'
export const supplementaryImportance = 'supplementary'

export const importanceValues = [
  coreImportance,
  standardImportance,
  supplementaryImportance,
] as const

export const PathImportance = Schema.Literals(importanceValues)
export const difficultyValues = [1, 2, 3] as const
export const QuestionDifficulty = Schema.Literals(difficultyValues)

export const awaitingVerification = 'awaiting_verification'
export const verificationFailed = 'verification_failed'
export const DraftQueue = Schema.Literals([awaitingVerification, verificationFailed])
export const adminVerification = 'admin'
export const mcpVerification = 'mcp'
