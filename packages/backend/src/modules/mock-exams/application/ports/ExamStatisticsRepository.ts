import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { Percent } from '@inzpro/domain/common/percent'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { ExamActiveSeconds } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type FinishedExamStatistic = {
  readonly blueprintId: ExamBlueprintId
  readonly blueprintVersion: ExamBlueprintVersion
  readonly studyDay: DateTimeUtc
  readonly percent: Percent
  readonly isPassed: boolean
  readonly activeSeconds: ExamActiveSeconds
}

export class ExamStatisticsRepository extends Context.Service<
  ExamStatisticsRepository,
  {
    readonly recordFinishedExam: (
      statistic: FinishedExamStatistic,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/mock-exams/ExamStatisticsRepository') {}
