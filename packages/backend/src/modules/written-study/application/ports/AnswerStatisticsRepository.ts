import { type Array as Arr, Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { AnsweredStatistic } from '../../domain/AnswerStatistics.js'

export class AnswerStatisticsRepository extends Context.Service<
  AnswerStatisticsRepository,
  {
    readonly record: (
      answers: Arr.NonEmptyReadonlyArray<AnsweredStatistic>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/written-study/AnswerStatisticsRepository') {}
