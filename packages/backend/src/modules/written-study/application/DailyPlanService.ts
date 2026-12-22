import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, type DateTime, Effect, Option } from 'effect'
import type {
  DailyPlanRecord,
  DailyPlan,
} from '~backend/modules/daily-plan/domain/DailyPlanModel.js'
import {
  closesPlannedRound,
  dailyPlanOf,
  draftDailyPlan,
  isCountedPlanAnswer,
  type RoundCoverage,
} from '~backend/modules/daily-plan/domain/DailyPlanRules.js'
import type { LearningRoundProgress } from '~backend/modules/learning/domain/LearningRoundModel.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'

import type { StudyWriteError, StudyReadError } from './Errors.js'
import { StudyReader } from './StudyReader.js'
import { StudyRepository } from './StudyRepository.js'

export class WrittenDailyPlanService extends Context.Service<
  WrittenDailyPlanService,
  {
    readonly prepareDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      examAt: DateTime.Utc,
      progress: LearningRoundProgress,
      now: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, StudyWriteError | StudyReadError>
    readonly recordDailyPlanAnswer: (
      userId: UserId,
      pathId: QualificationPathId,
      now: DateTime.Utc,
      coverage: RoundCoverage,
    ) => Effect.Effect<boolean, StudyWriteError>
    readonly currentDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      examAt: DateTime.Utc,
      now: DateTime.Utc,
    ) => Effect.Effect<DailyPlan, StudyWriteError | StudyReadError>
  }
>()('api/modules/written-study/WrittenDailyPlanService') {
  static readonly layer = Layer.effect(
    WrittenDailyPlanService,
    Effect.gen(function* () {
      const studyReader = yield* StudyReader
      const studyRepository = yield* StudyRepository

      const prepareDailyPlan = Effect.fn('WrittenDailyPlanService.prepareDailyPlan')(function* (
        userId: UserId,
        pathId: QualificationPathId,
        examAt: DateTime.Utc,
        progress: LearningRoundProgress,
        now: DateTime.Utc,
      ) {
        const studyDay = studyDayOf(now).start
        const frozen = yield* studyReader.dailyPlan(userId, pathId, studyDay)
        const settings = yield* studyReader.dailyPlanSettings(userId, pathId)
        const draft = draftDailyPlan({ now, examAt, progress, settings })

        if (Option.isSome(frozen) || Option.isNone(draft)) {
          return frozen
        }

        yield* studyRepository.createDailyPlan(userId, pathId, draft.value)

        return yield* studyReader.dailyPlan(userId, pathId, studyDay)
      })

      const recordDailyPlanAnswer = Effect.fn('WrittenDailyPlanService.recordDailyPlanAnswer')(
        function* (
          userId: UserId,
          pathId: QualificationPathId,
          now: DateTime.Utc,
          coverage: RoundCoverage,
        ) {
          const studyDay = studyDayOf(now).start

          const reachedTarget =
            isCountedPlanAnswer(coverage) &&
            (yield* studyRepository.countDailyPlanAnswer(userId, pathId, studyDay))

          const finishedRound =
            closesPlannedRound(coverage) &&
            (yield* studyRepository.completeDailyPlanRound(userId, pathId, studyDay))

          return reachedTarget || finishedRound
        },
      )

      const currentDailyPlan = Effect.fn('WrittenDailyPlanService.currentDailyPlan')(function* (
        userId: UserId,
        pathId: QualificationPathId,
        examAt: DateTime.Utc,
        now: DateTime.Utc,
      ) {
        const progress = yield* studyReader.learningRound(userId, pathId)
        const record = yield* prepareDailyPlan(userId, pathId, examAt, progress, now)
        const settings = yield* studyReader.dailyPlanSettings(userId, pathId)

        const paceStart = yield* Effect.transposeOption(
          Option.map(record, ({ round, settingsVersion }) =>
            studyReader.firstDailyPlanOfPace(userId, pathId, round, settingsVersion),
          ),
        )

        return dailyPlanOf({ now, examAt, record, paceStart: Option.flatten(paceStart), settings })
      })

      return WrittenDailyPlanService.of({
        prepareDailyPlan,
        recordDailyPlanAnswer,
        currentDailyPlan,
      })
    }),
  )
}
