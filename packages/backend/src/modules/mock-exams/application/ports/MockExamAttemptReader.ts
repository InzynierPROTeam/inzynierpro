import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type {
  AttemptQuestionPosition,
  MockExamAttemptId,
  MockExamAttemptStatus,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import { Context, type Effect, type Option } from 'effect'
import type { GrantedBadge } from '~backend/modules/gamification/public.js'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AttemptQuestion } from '../../domain/AttemptQuestion.js'
import type { ExamBlueprintSection } from '../../domain/ExamBlueprint.js'
import type { MockExamResult } from '../../domain/ExamScoringPolicy.js'
import type { AttemptKey, MockExamAttempt } from '../../domain/MockExamAttempt.js'

export type AttemptSummary = {
  readonly attempt: MockExamAttempt
  readonly earnedXp: LearningXp
  readonly badges: ReadonlyArray<GrantedBadge>
  readonly result: Option.Option<MockExamResult>
}

export type AttemptDetails = AttemptSummary & {
  readonly blueprintPassThreshold: QuestionCount
  readonly sections: ReadonlyArray<
    Pick<ExamBlueprintSection, 'position' | 'name' | 'questionCount'>
  >
  readonly questions: ReadonlyArray<{
    readonly position: AttemptQuestionPosition
    readonly isAnswered: boolean
    readonly isFlagged: boolean
  }>
  readonly hasFinishedRetry: boolean
}

export type ReviewedQuestion = AttemptQuestion & {
  readonly correctAnswerId: QuestionAnswerId
  readonly explanation: RichContent
}

export class MockExamAttemptReader extends Context.Service<
  MockExamAttemptReader,
  {
    readonly unfinished: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<AttemptSummary>, InfrastructureError>
    readonly latestId: (
      userId: UserId,
      pathId: QualificationPathId,
    ) => Effect.Effect<Option.Option<MockExamAttemptId>, InfrastructureError>
    readonly details: (
      key: AttemptKey,
    ) => Effect.Effect<Option.Option<AttemptDetails>, InfrastructureError>
    readonly question: (
      key: AttemptKey,
      position: AttemptQuestionPosition,
    ) => Effect.Effect<
      Option.Option<{
        readonly status: MockExamAttemptStatus
        readonly question: AttemptQuestion
      }>,
      InfrastructureError
    >
    readonly retryQuestionCount: (
      attemptId: MockExamAttemptId,
    ) => Effect.Effect<QuestionCount, InfrastructureError>
    readonly history: (
      userId: UserId,
      pathId: QualificationPathId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<AttemptSummary>, InfrastructureError | InvalidCursor>
    readonly review: (
      key: AttemptKey,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ReviewedQuestion>, InfrastructureError | InvalidCursor>
  }
>()('backend/mock-exams/MockExamAttemptReader') {}
