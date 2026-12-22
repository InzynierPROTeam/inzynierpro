import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  KnowledgeCheckFormat,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type {
  KnowledgeCheckCandidate,
  OralQuizCheck,
  OralSessionQuiz,
} from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import type { KnowledgeCheckStatistics } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class OralSessionQuizReader extends Context.Service<
  OralSessionQuizReader,
  {
    readonly hasIncorrectAnswer: (
      quizId: OralSessionQuiz['id'],
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly availableFormats: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckFormat>, InfrastructureError>
    readonly candidates: (
      sessionId: OralStudySessionId,
      formats: ReadonlyArray<KnowledgeCheckFormat>,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckCandidate>, InfrastructureError>
    readonly quiz: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
    ) => Effect.Effect<Option.Option<OralSessionQuiz>, InfrastructureError>
    readonly checks: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralQuizCheck>, InfrastructureError | InvalidCursor>
    readonly check: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      position: OralQuizCheckPosition,
    ) => Effect.Effect<Option.Option<OralQuizCheck>, InfrastructureError>
    readonly checkStatistics: (
      knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckStatistics>, InfrastructureError>
  }
>()('api/modules/oral-study/OralSessionQuizReader') {}
