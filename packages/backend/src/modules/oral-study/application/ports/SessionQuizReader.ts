import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { KnowledgeCheckFormat } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  KnowledgeCheckCandidate,
  SessionQuiz,
  QuizCheck,
} from '../../domain/quiz/SessionQuiz.js'
import type { SessionKey } from './StudySessionRepository.js'

export class SessionQuizReader extends Context.Service<
  SessionQuizReader,
  {
    readonly quiz: (
      key: SessionKey,
    ) => Effect.Effect<Option.Option<SessionQuiz>, InfrastructureError>
    readonly check: (
      key: SessionKey,
      position: OralQuizCheckPosition,
    ) => Effect.Effect<Option.Option<QuizCheck>, InfrastructureError>
    readonly checks: (
      key: SessionKey,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuizCheck>, InfrastructureError | InvalidCursor>
    readonly candidates: (
      sessionId: OralStudySessionId,
      formats: ReadonlyArray<KnowledgeCheckFormat>,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckCandidate>, InfrastructureError>
    readonly availableFormats: (
      sessionId: OralStudySessionId,
    ) => Effect.Effect<ReadonlyArray<KnowledgeCheckFormat>, InfrastructureError>
    readonly hasIncorrectAnswer: (
      quizId: OralSessionQuizId,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/oral-study/SessionQuizReader') {}
