import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  abandonedAttempt,
  finishedAttempt,
  inProgressAttempt,
  MockExamAttemptId,
  MockExamEndReason,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const ClosedPause = Schema.Struct({ pausedAt: DateTimeUtc, endedAt: DateTimeUtc })

export type ClosedPause = typeof ClosedPause.Type

const attemptFields = {
  id: MockExamAttemptId,
  userId: UserId,
  pathId: QualificationPathId,
  goalVersion: UserExamGoalVersion,
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  retryOf: Schema.Option(MockExamAttemptId),
  startedAt: DateTimeUtc,
  duration: Schema.Duration,
  closedPauses: Schema.Array(ClosedPause),
}

export const MockExamAttempt = Schema.TaggedUnion({
  InProgress: attemptFields,
  Paused: { ...attemptFields, pausedAt: DateTimeUtc },
  Finished: { ...attemptFields, finishedAt: DateTimeUtc, endReason: MockExamEndReason },
  Abandoned: { ...attemptFields, abandonedAt: DateTimeUtc },
})

export type MockExamAttempt = typeof MockExamAttempt.Type

export type FinishedAttempt = typeof MockExamAttempt.cases.Finished.Type

export type AttemptKey = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly attemptId: MockExamAttemptId
}

const statusByTag = {
  InProgress: inProgressAttempt,
  Paused: pausedAttempt,
  Finished: finishedAttempt,
  Abandoned: abandonedAttempt,
} as const

export const statusOf = ({ _tag }: MockExamAttempt) => statusByTag[_tag]
