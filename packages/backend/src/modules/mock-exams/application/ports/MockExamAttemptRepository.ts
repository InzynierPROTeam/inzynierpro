import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
  MockExamAttemptId,
  MockExamAttemptStatus,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Duration, type Effect, type Option } from 'effect'
import type { GrantedBadge } from '~backend/modules/learning-xp/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AttemptQuestion } from '../../domain/AttemptQuestion.js'
import type { DrawnQuestion, ExamCandidate } from '../../domain/ExamDrawPolicy.js'
import type { AnswerSheet, MockExamResult } from '../../domain/ExamScoringPolicy.js'
import type { AttemptKey, FinishedAttempt, MockExamAttempt } from '../../domain/MockExamAttempt.js'
import type { TransitionEvent } from '../../domain/MockExamAttemptDecider.js'

export type LockedAttemptKey = Pick<AttemptKey, 'userId' | 'attemptId'> & {
  readonly pathId?: QualificationPathId
}

export type NewMockExamAttempt = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly goalVersion: UserExamGoalVersion
  readonly blueprintId: ExamBlueprintId
  readonly blueprintVersion: ExamBlueprintVersion
  readonly retryOf: Option.Option<MockExamAttemptId>
  readonly status: MockExamAttemptStatus
  readonly questionVersion: AttemptQuestionVersion
  readonly startedAt: DateTimeUtc
  readonly questions: ReadonlyArray<DrawnQuestion>
}

export type PauseTotals = Pick<MockExamResult, 'pauseCount' | 'pauseSeconds'>

export type AttemptOutcome = {
  readonly result: MockExamResult
  readonly earnedXp: LearningXp
  readonly badges: ReadonlyArray<GrantedBadge>
}

export type RetrySource = {
  readonly blueprintId: ExamBlueprintId
  readonly blueprintVersion: ExamBlueprintVersion
  readonly duration: Duration.Duration
  readonly isFinished: boolean
  readonly isRetry: boolean
  readonly passed: Option.Option<boolean>
  readonly hasFinishedRetry: boolean
}

export class MockExamAttemptRepository extends Context.Service<
  MockExamAttemptRepository,
  {
    readonly lock: (
      key: LockedAttemptKey,
    ) => Effect.Effect<Option.Option<MockExamAttempt>, InfrastructureError>
    readonly create: (
      attempt: NewMockExamAttempt,
    ) => Effect.Effect<MockExamAttemptId, InfrastructureError>
    readonly save: (
      attempt: MockExamAttempt,
      event: TransitionEvent,
      pauses: PauseTotals,
    ) => Effect.Effect<void, InfrastructureError>
    readonly question: (
      attemptId: MockExamAttemptId,
      position: AttemptQuestionPosition,
    ) => Effect.Effect<Option.Option<AttemptQuestion>, InfrastructureError>
    readonly saveQuestion: (
      attemptId: MockExamAttemptId,
      question: AttemptQuestion,
    ) => Effect.Effect<void, InfrastructureError>
    readonly freezeAnswerSheet: (
      attempt: FinishedAttempt,
    ) => Effect.Effect<AnswerSheet, InfrastructureError>
    readonly finish: (
      attempt: FinishedAttempt,
      outcome: AttemptOutcome,
    ) => Effect.Effect<void, InfrastructureError>
    readonly countPassedFullExams: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<number, InfrastructureError>
    readonly retrySource: (
      key: AttemptKey,
    ) => Effect.Effect<Option.Option<RetrySource>, InfrastructureError>
    readonly retryableQuestions: (
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<ReadonlyArray<ExamCandidate>, InfrastructureError>
    readonly deletePathAttempts: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/MockExamAttemptRepository') {}
