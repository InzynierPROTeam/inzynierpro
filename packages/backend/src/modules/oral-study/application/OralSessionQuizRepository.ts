import type { OralSessionQuizId } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { Context, type Effect } from 'effect'
import type { StudyWriteError } from '~backend/modules/oral-study/application/Errors.js'
import type {
  NewOralSessionQuiz,
  OralQuizAnswer,
} from '~backend/modules/oral-study/domain/OralSessionQuizModel.js'
import type { KnowledgeCheckStatisticAnswer } from '~backend/modules/oral-study/domain/OralStatisticsModel.js'

export class OralSessionQuizRepository extends Context.Service<
  OralSessionQuizRepository,
  {
    readonly createQuiz: (quiz: NewOralSessionQuiz) => Effect.Effect<void, StudyWriteError>
    readonly recordAnswer: (
      quizId: OralSessionQuizId,
      position: OralQuizCheckPosition,
      answer: OralQuizAnswer,
    ) => Effect.Effect<void, StudyWriteError>
    readonly recordCheckStatistic: (
      statistic: KnowledgeCheckStatisticAnswer,
    ) => Effect.Effect<void, StudyWriteError>
  }
>()('api/modules/oral-study/OralSessionQuizRepository') {}
