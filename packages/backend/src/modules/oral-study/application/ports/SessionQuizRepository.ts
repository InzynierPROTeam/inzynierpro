import type { OralKnowledgeCheckOptionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewSessionQuiz } from '../../domain/quiz/SessionQuiz.js'

export type SubmittedSelection = {
  readonly selectedOptionIds: ReadonlyArray<OralKnowledgeCheckOptionId>
  readonly isCorrect: boolean
  readonly answeredAt: DateTime.Utc
}

export class SessionQuizRepository extends Context.Service<
  SessionQuizRepository,
  {
    readonly create: (quiz: NewSessionQuiz) => Effect.Effect<void, InfrastructureError>
    readonly recordAnswer: (
      quizId: OralSessionQuizId,
      position: OralQuizCheckPosition,
      answer: SubmittedSelection,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/SessionQuizRepository') {}
