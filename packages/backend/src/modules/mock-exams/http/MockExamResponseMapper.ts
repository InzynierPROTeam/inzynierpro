import type {
  AttemptQuestion as AttemptQuestionDto,
  AttemptReviewQuestion as AttemptReviewQuestionDto,
  MockExamAttempt as MockExamAttemptDto,
  MockExamAttemptSummary as MockExamAttemptSummaryDto,
  MockExamPreview as MockExamPreviewDto,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExamDurationMinutes } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamActiveSeconds,
  ExamPauseCount,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { type DateTime, Duration, type Effect, Option } from 'effect'
import * as SharedResponseMapper from '~backend/modules/learning-content/http/SharedResponseMapper.js'
import type { CursorPage } from '~backend/runtime/database/CursorPagination.js'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { AttemptView } from '../application/AttemptView.js'
import type * as GetAttemptReviewQuery from '../application/GetAttemptReviewQuery.js'
import type * as GetMockExamPreviewQuery from '../application/GetMockExamPreviewQuery.js'
import type { AttemptSummary } from '../application/ports/MockExamAttemptReader.js'
import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { MockExamAttempt, statusOf } from '../domain/MockExamAttempt.js'

type Ending = {
  readonly finishedAt: Option.Option<DateTime.Utc>
  readonly endReason: MockExamAttemptSummaryDto['endReason']
  readonly pauseCount: ExamPauseCount
  readonly pauseSeconds: ExamActiveSeconds
}

const unended: Ending = {
  finishedAt: Option.none(),
  endReason: null,
  pauseCount: ExamPauseCount.make(0),
  pauseSeconds: ExamActiveSeconds.make(0),
}

const endingOf = MockExamAttempt.match({
  InProgress: () => unended,
  Paused: () => unended,
  Finished: (attempt): Ending => ({
    finishedAt: Option.some(attempt.finishedAt),
    endReason: attempt.endReason,
    ...AttemptClockPolicy.pausesOf(attempt),
  }),
  Abandoned: (attempt): Ending => ({
    ...unended,
    finishedAt: Option.some(attempt.abandonedAt),
    ...AttemptClockPolicy.pausesOf(attempt),
  }),
})

export const toSummaryResponse = ({
  attempt,
  earnedXp,
  badges,
  result,
}: AttemptSummary): MockExamAttemptSummaryDto => {
  const { finishedAt, ...ending } = endingOf(attempt)

  return {
    id: attempt.id,
    retryOf: Option.getOrNull(attempt.retryOf),
    earnedXp,
    badges,
    status: statusOf(attempt),
    startedAt: dateTimeUtcToUtcIsoDateTime(attempt.startedAt),
    finishedAt: Option.getOrNull(Option.map(finishedAt, dateTimeUtcToUtcIsoDateTime)),
    ...ending,
    result: Option.getOrNull(
      Option.map(result, scored => ({ ...scored, passed: Option.getOrNull(scored.passed) })),
    ),
  }
}

export const toAttemptResponse = (view: AttemptView): MockExamAttemptDto => ({
  ...toSummaryResponse(view),
  retryQuestionCount: view.retryQuestionCount,
  deadline: dateTimeUtcToUtcIsoDateTime(view.deadline),
  serverTime: dateTimeUtcToUtcIsoDateTime(view.serverTime),
  durationMinutes: ExamDurationMinutes.make(Duration.toMinutes(view.attempt.duration)),
  passThreshold: view.passThreshold,
  questionCount: ExamBlueprintPolicy.questionCountOf(view.sections),
  sections: view.sections,
  questions: view.questions,
})

export const toPreviewResponse = ({
  qualificationPathId,
  blueprint,
  unavailableReason,
  unfinishedAttempt,
}: Effect.Success<ReturnType<typeof GetMockExamPreviewQuery.execute>>): MockExamPreviewDto => ({
  qualificationPathId,
  blueprint: Option.getOrNull(
    Option.map(blueprint, ({ durationMinutes, passThreshold, sections }) => ({
      durationMinutes,
      questionCount: ExamBlueprintPolicy.questionCountOf(sections),
      passThreshold,
      sections,
    })),
  ),
  unavailableReason: Option.getOrNull(unavailableReason),
  unfinishedAttempt: Option.getOrNull(Option.map(unfinishedAttempt, toSummaryResponse)),
})

export const toQuestionResponse = ({
  answeredAt: _answeredAt,
  selectedAnswerId,
  ...question
}: AttemptQuestion): AttemptQuestionDto => ({
  ...question,
  selectedAnswerId: Option.getOrNull(selectedAnswerId),
})

export const toPageResponse = <A>({ data, meta }: CursorPage<A>): CursorPage<A> => ({
  data,
  meta: meta.nextCursor === undefined ? { hasMore: meta.hasMore } : meta,
})

export type ReviewItem = Effect.Success<
  ReturnType<typeof GetAttemptReviewQuery.execute>
>['data'][number]

export const toReviewQuestionResponse = (
  { correctAnswerId, explanation, references, isFavorite, note, ...question }: ReviewItem,
  addresses: ContentAssetAddresses,
): AttemptReviewQuestionDto => ({
  ...toQuestionResponse(question),
  correctAnswerId,
  explanation: toResolvedRichContentResponse(explanation, addresses),
  references: references.map(reference =>
    SharedResponseMapper.toQuestionReferenceResponse(reference, addresses),
  ),
  isFavorite,
  note: Option.getOrNull(
    Option.map(note, ({ updatedAt, ...written }) => ({
      ...written,
      updatedAt: dateTimeUtcToUtcIsoDateTime(updatedAt),
    })),
  ),
})
