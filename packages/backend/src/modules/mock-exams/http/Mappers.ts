import type {
  AttemptReviewQuestion as AttemptReviewQuestionDto,
  AttemptQuestion as AttemptQuestionDto,
  MockExamAttempt as MockExamAttemptDto,
  MockExamAttemptSummary as MockExamAttemptSummaryDto,
  MockExamPreview as MockExamPreviewDto,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { MockExamUnavailableReason } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import type { CursorPage } from '~backend/database/CursorPagination.js'
import type { ContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetService.js'
import type { WithQuestionReferences } from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import {
  toQuestionReferenceDto,
  toResolvedRichContentDto,
} from '~backend/modules/learning-content/http/Mappers.js'
import type { LearningRewards } from '~backend/modules/learning-xp/domain/LearningRewardModel.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import { toQuestionNoteDto } from '~backend/modules/learning/http/Mappers.js'
import type { ExamBlueprintPreview } from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import { blueprintQuestionCount } from '~backend/modules/mock-exams/domain/ExamBlueprintRules.js'
import type {
  AttemptReviewQuestion,
  AttemptQuestion,
  MockExamAttempt,
  MockExamAttemptSummary,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'

export const toAttemptSummaryDto = (
  attempt: MockExamAttemptSummary,
): MockExamAttemptSummaryDto => ({
  id: attempt.id,
  retryOf: Option.getOrNull(attempt.retryOf),
  earnedXp: attempt.earnedXp,
  status: attempt.status,
  startedAt: dateTimeUtcToUtcIsoDateTime(attempt.startedAt),
  finishedAt: Option.match(attempt.finishedAt, {
    onNone: () => null,
    onSome: dateTimeUtcToUtcIsoDateTime,
  }),
  endReason: Option.getOrNull(attempt.endReason),
  pauseCount: attempt.pauseCount,
  pauseSeconds: attempt.pauseSeconds,
  result: Option.match(attempt.result, {
    onNone: () => null,
    onSome: result => ({ ...result, passed: Option.getOrNull(result.passed) }),
  }),
})

export const toMockExamPreviewDto = (preview: {
  readonly qualificationPathId: QualificationPathId
  readonly blueprint: Option.Option<ExamBlueprintPreview>
  readonly unavailableReason: Option.Option<MockExamUnavailableReason>
  readonly unfinishedAttempt: Option.Option<MockExamAttemptSummary>
}): MockExamPreviewDto => ({
  qualificationPathId: preview.qualificationPathId,
  blueprint: Option.match(preview.blueprint, {
    onNone: () => null,
    onSome: blueprint => ({
      durationMinutes: blueprint.durationMinutes,
      questionCount: blueprintQuestionCount(blueprint.sections),
      passThreshold: blueprint.passThreshold,
      sections: blueprint.sections,
    }),
  }),
  unavailableReason: Option.getOrNull(preview.unavailableReason),
  unfinishedAttempt: Option.match(preview.unfinishedAttempt, {
    onNone: () => null,
    onSome: toAttemptSummaryDto,
  }),
})

export const toMockExamAttemptDto = (
  attempt: MockExamAttempt,
  serverTime: DateTime.Utc,
): MockExamAttemptDto => ({
  ...toAttemptSummaryDto(attempt),
  retryQuestionCount: attempt.retryQuestionCount,
  deadline: dateTimeUtcToUtcIsoDateTime(attempt.deadline),
  serverTime: dateTimeUtcToUtcIsoDateTime(serverTime),
  durationMinutes: attempt.durationMinutes,
  passThreshold: attempt.passThreshold,
  questionCount: attempt.questionCount,
  sections: attempt.sections,
  questions: attempt.questions,
})

export const toMockExamAttemptResponse = (attempt: MockExamAttempt) =>
  Effect.map(DateTime.now, now => toMockExamAttemptDto(attempt, now))

export const toNullableMockExamAttemptResponse = (attempt: Option.Option<MockExamAttempt>) =>
  Option.match(attempt, {
    onNone: () => Effect.succeed(null),
    onSome: toMockExamAttemptResponse,
  })

export const toFinishMockExamAttemptResponse = (
  finished: Option.Option<{ readonly attempt: MockExamAttempt; readonly rewards: LearningRewards }>,
) =>
  Option.match(finished, {
    onNone: () => Effect.succeed(null),
    onSome: ({ attempt, rewards }) =>
      Effect.map(toMockExamAttemptResponse(attempt), response => ({
        attempt: response,
        rewards: toLearningRewardsDto(rewards),
      })),
  })

export const toAttemptQuestionDto = (question: AttemptQuestion): AttemptQuestionDto => ({
  ...question,
  selectedAnswerId: Option.getOrNull(question.selectedAnswerId),
})

export const toAttemptReviewQuestionDto = (
  { question, references }: WithQuestionReferences<AttemptReviewQuestion>,
  addresses: ContentAssetAddresses,
): AttemptReviewQuestionDto => ({
  ...toAttemptQuestionDto(question),
  correctAnswerId: question.correctAnswerId,
  explanation: toResolvedRichContentDto(question.explanation, addresses),
  references: references.map(reference => toQuestionReferenceDto(reference, addresses)),
  isFavorite: question.isFavorite,
  note: Option.match(question.note, { onNone: () => null, onSome: toQuestionNoteDto }),
})

export const toMockExamPageDto = <A, B>(
  page: CursorPage<A>,
  map: (item: A) => B,
): CursorPage<B> => ({
  data: page.data.map(map),
  meta: page.meta.nextCursor === undefined ? { hasMore: page.meta.hasMore } : page.meta,
})
