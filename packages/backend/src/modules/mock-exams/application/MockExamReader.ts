import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type {
  AttemptQuestionPosition,
  MockExamAttemptId,
  MockExamAttemptStatus,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  ExamBlueprint,
  ExamSectionEligibility,
} from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import type {
  AttemptReviewQuestion,
  FinalAttemptAnswer,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import type {
  AttemptQuestion,
  CandidateAnswer,
  ExamCandidate,
  MockExamAttemptSummary,
  StoredAttemptScore,
  StoredMockExamAttempt,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import type {
  MockExamScoreStatistics,
  MockExamStatistics,
} from '~backend/modules/mock-exams/domain/MockExamStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class MockExamReader extends Context.Service<
  MockExamReader,
  {
    readonly hasFivePassedAttempts: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly scoreAttempt: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<StoredAttemptScore>, InfrastructureError>
    readonly retryCandidates: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<
      ReadonlyArray<
        ExamCandidate & { blueprintId: ExamBlueprintId; blueprintVersion: ExamBlueprintVersion }
      >,
      InfrastructureError
    >
    readonly finalAnswers: (
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<ReadonlyArray<FinalAttemptAnswer>, InfrastructureError>
    readonly history: (
      userId: UserId,
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<MockExamAttemptSummary>, InfrastructureError | InvalidCursor>
    readonly review: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<AttemptReviewQuestion>, InfrastructureError | InvalidCursor>
    readonly pathBlueprint: (
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<ExamBlueprint>, InfrastructureError>
    readonly blueprint: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<Option.Option<ExamBlueprint>, InfrastructureError>
    readonly assignedPaths: (
      blueprintId: ExamBlueprintId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly pathDocumentIds: (
      pathId: QualificationPathId,
    ) => Effect.Effect<ReadonlyArray<ReferenceDocumentId>, InfrastructureError>
    readonly sectionEligibility: (
      pathId: QualificationPathId,
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
    ) => Effect.Effect<ReadonlyArray<ExamSectionEligibility>, InfrastructureError>
    readonly sectionCandidates: (
      pathId: QualificationPathId,
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
    ) => Effect.Effect<ReadonlyArray<ExamCandidate>, InfrastructureError>
    readonly candidateAnswers: (
      revisionIds: ReadonlyArray<QuestionRevisionId>,
    ) => Effect.Effect<ReadonlyArray<CandidateAnswer>, InfrastructureError>
    readonly unfinishedAttempt: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<MockExamAttemptSummary>, InfrastructureError>
    readonly latestAttemptId: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<MockExamAttemptId>, InfrastructureError>
    readonly storedAttempt: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<StoredMockExamAttempt>, InfrastructureError>
    readonly attemptStatus: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<Option.Option<MockExamAttemptStatus>, InfrastructureError>
    readonly attemptQuestion: (
      userId: UserId,
      pathId: QualificationPathId,
      attemptId: MockExamAttemptId,
      position: AttemptQuestionPosition,
    ) => Effect.Effect<Option.Option<AttemptQuestion>, InfrastructureError>
    readonly attemptStatistics: (
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
    ) => Effect.Effect<ReadonlyArray<MockExamStatistics>, InfrastructureError>
    readonly scoreStatistics: (
      blueprintId: ExamBlueprintId,
      version: ExamBlueprintVersion,
    ) => Effect.Effect<ReadonlyArray<MockExamScoreStatistics>, InfrastructureError>
  }
>()('api/modules/mock-exams/MockExamReader') {}
