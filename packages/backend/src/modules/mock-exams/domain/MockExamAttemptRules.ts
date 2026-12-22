import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { type DateTime, Option } from 'effect'
import type {
  AttemptScoreCounts,
  AttemptTiming,
  MockExamAttempt,
  MockExamResult,
  StoredAttemptScore,
  StoredMockExamAttempt,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import { attemptDeadline } from '~backend/modules/mock-exams/domain/MockExamClockRules.js'

const attemptPassThreshold = (
  isRetry: boolean,
  blueprintPassThreshold: QuestionCount,
  questionCount: QuestionCount,
) => (isRetry ? questionCount : blueprintPassThreshold)

export const currentAttempt = (
  { blueprintPassThreshold, pauses, ...attempt }: StoredMockExamAttempt,
  now: DateTime.Utc,
): MockExamAttempt => ({
  ...attempt,
  deadline: attemptDeadline({ ...attempt, pauses }, now),
  passThreshold: attemptPassThreshold(
    Option.isSome(attempt.retryOf),
    blueprintPassThreshold,
    attempt.questionCount,
  ),
})

export const attemptScoreCounts = ({
  blueprintPassThreshold,
  questionCount,
  ...score
}: StoredAttemptScore): AttemptScoreCounts => ({
  ...score,
  passThreshold: attemptPassThreshold(score.isRetry, blueprintPassThreshold, questionCount),
})

export const scoreAttempt = (
  counts: AttemptScoreCounts,
  timing: AttemptTiming,
): MockExamResult => ({
  correct: counts.correct,
  incorrect: QuestionCount.make(counts.total - counts.correct),
  unanswered: counts.unanswered,
  scored: counts.total,
  percent: ratioToPercent(calculateCompletionRatio(counts.correct, counts.total)),
  passed:
    counts.withdrawn > 0 ? Option.none() : Option.some(counts.correct >= counts.passThreshold),
  activeSeconds: timing.activeSeconds,
  pauseCount: timing.pauseCount,
  pauseSeconds: timing.pauseSeconds,
  sections: counts.sections,
})
