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
import type { StudyReadError } from '~backend/modules/oral-study/application/Errors.js'
import type {
  KnowledgeCheckCandidate,
  OralQuizCheck,
  OralSessionQuiz,
} from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import type { KnowledgeCheckStatistics } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'

export class OralSessionQuizReader extends Context.Service<
  OralSessionQuizReader,
  {
    readonly hasIncorrectAnswer: (
      quizId: OralSessionQuiz['id'],
    ) => Effect.Effect<boolean, StudyReadError>
    readonly availableFormats: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckFormat>, StudyReadError>
    readonly candidates: (
      sessionId: OralStudySessionId,
      formats: ReadonlyArray<KnowledgeCheckFormat>,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckCandidate>, StudyReadError>
    readonly quiz: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
    ) => Effect.Effect<Option.Option<OralSessionQuiz>, StudyReadError>
    readonly checks: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<OralQuizCheck>, StudyReadError | InvalidCursor>
    readonly check: (
      userId: UserId,
      pathId: QualificationPathId,
      sessionId: OralStudySessionId,
      position: OralQuizCheckPosition,
    ) => Effect.Effect<Option.Option<OralQuizCheck>, StudyReadError>
    readonly checkStatistics: (
      knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckStatistics>, StudyReadError>
  }
>()('api/modules/oral-study/OralSessionQuizReader') {}
