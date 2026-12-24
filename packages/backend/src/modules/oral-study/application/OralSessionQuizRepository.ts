import type { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { OralSessionQuizId } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { Context, type Effect } from 'effect'
import type {
  NewOralSessionQuiz,
  OralQuizAnswer,
} from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import type { KnowledgeCheckStatisticAnswer } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class OralSessionQuizRepository extends Context.Service<
  OralSessionQuizRepository,
  {
    readonly createQuiz: (quiz: NewOralSessionQuiz) => Effect.Effect<void, InfrastructureError>
    readonly recordAnswer: (
      quizId: OralSessionQuizId,
      position: OralQuizCheckPosition,
      answer: OralQuizAnswer,
    ) => Effect.Effect<void, InfrastructureError>
    readonly storeAnswerXp: (
      quizId: OralSessionQuizId,
      position: OralQuizCheckPosition,
      earnedXp: LearningXp,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordCheckStatistic: (
      statistic: KnowledgeCheckStatisticAnswer,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/oral-study/OralSessionQuizRepository') {}
