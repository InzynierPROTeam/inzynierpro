import {
  ExamActiveSeconds,
  ExamPauseCount,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Duration } from 'effect'

import { type FinishedAttempt, MockExamAttempt } from './MockExamAttempt.js'

const closedPauseTime = ({ closedPauses }: MockExamAttempt) =>
  closedPauses.reduce(
    (total, pause) => Duration.sum(total, DateTime.distance(pause.pausedAt, pause.endedAt)),
    Duration.zero,
  )

const pausedTime = (attempt: MockExamAttempt, now: DateTime.Utc) =>
  MockExamAttempt.guards.Paused(attempt)
    ? Duration.sum(
        closedPauseTime(attempt),
        DateTime.distance(attempt.pausedAt, DateTime.max(now, attempt.pausedAt)),
      )
    : closedPauseTime(attempt)

const wholeSeconds = (duration: Duration.Duration) =>
  ExamActiveSeconds.make(Math.max(0, Math.floor(Duration.toSeconds(duration))))

export const deadlineOf = (attempt: MockExamAttempt, now: DateTime.Utc) =>
  DateTime.addDuration(attempt.startedAt, Duration.sum(attempt.duration, pausedTime(attempt, now)))

export const isDue = (attempt: MockExamAttempt, now: DateTime.Utc) =>
  MockExamAttempt.guards.InProgress(attempt) && !DateTime.isLessThan(now, deadlineOf(attempt, now))

export const pausesOf = (attempt: MockExamAttempt) => ({
  pauseCount: ExamPauseCount.make(attempt.closedPauses.length),
  pauseSeconds: wholeSeconds(closedPauseTime(attempt)),
})

export const activeSecondsOf = (attempt: FinishedAttempt) =>
  wholeSeconds(
    Duration.subtract(
      DateTime.distance(attempt.startedAt, attempt.finishedAt),
      closedPauseTime(attempt),
    ),
  )
