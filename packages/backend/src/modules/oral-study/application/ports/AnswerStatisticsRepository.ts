import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AssessmentStatistic, CheckStatistic } from '../../domain/AnswerStatistics.js'

export class AnswerStatisticsRepository extends Context.Service<
  AnswerStatisticsRepository,
  {
    readonly recordAssessment: (
      statistic: AssessmentStatistic,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordCheck: (statistic: CheckStatistic) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/AnswerStatisticsRepository') {}
