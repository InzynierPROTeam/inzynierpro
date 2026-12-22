import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type {
  abandonedAttempt,
  finishedAttempt,
  inProgressAttempt,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { NewExamBlueprintVersion } from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import type {
  AttemptClock,
  AttemptEnding,
  MockExamResult,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import type { NewMockExamAttempt } from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import type { FinishedAttemptStatistic } from '~backend/modules/mock-exams/domain/MockExamStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class MockExamRepository extends Context.Service<
  MockExamRepository,
  {
    readonly abandonAttempt: (
      attemptId: MockExamAttemptId,
      ending: AttemptEnding & { readonly status: typeof abandonedAttempt },
    ) => Effect.Effect<void, InfrastructureError>
    readonly scoreWithdrawnQuestions: (
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly finishAttempt: (
      attemptId: MockExamAttemptId,
      ending: AttemptEnding & { readonly status: typeof finishedAttempt },
      result: MockExamResult,
      earnedXp: LearningXp,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordFinishedAttemptStatistic: (
      statistic: FinishedAttemptStatistic,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createBlueprint: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockBlueprint: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly insertBlueprintVersion: (
      version: NewExamBlueprintVersion,
    ) => Effect.Effect<void, InfrastructureError>
    readonly assignBlueprint: (
      pathId: QualificationPathId,
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createAttempt: (
      attempt: NewMockExamAttempt,
    ) => Effect.Effect<MockExamAttemptId, InfrastructureError>
    readonly lockAttempt: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<AttemptClock>, InfrastructureError>
    readonly changeAttemptStatus: (
      attemptId: MockExamAttemptId,
      status: typeof inProgressAttempt | typeof pausedAttempt,
    ) => Effect.Effect<void, InfrastructureError>
    readonly startPause: (
      attemptId: MockExamAttemptId,
      pausedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly endOpenPause: (
      attemptId: MockExamAttemptId,
      endedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly saveAttemptAnswer: (
      attemptId: MockExamAttemptId,
      position: AttemptQuestionPosition,
      answerId: QuestionAnswerId,
      version: AttemptQuestionVersion,
    ) => Effect.Effect<void, InfrastructureError>
    readonly flagAttemptQuestion: (
      attemptId: MockExamAttemptId,
      position: AttemptQuestionPosition,
      isFlagged: boolean,
      version: AttemptQuestionVersion,
    ) => Effect.Effect<void, InfrastructureError>
    readonly resetPath: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/mock-exams/MockExamRepository') {}
