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
import { OralStudyReader } from './OralStudyReader.js'
import { OralStudyRepository } from './OralStudyRepository.js'

export class OralDailyPlanService extends Context.Service<
  OralDailyPlanService,
  {
    readonly prepareOralDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      examAt: DateTime.Utc,
      progress: LearningRoundProgress,
      now: DateTime.Utc,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, StudyWriteError | StudyReadError>
    readonly recordOralDailyPlanAnswer: (
      userId: UserId,
      pathId: QualificationPathId,
      now: DateTime.Utc,
      coverage: RoundCoverage,
    ) => Effect.Effect<boolean, StudyWriteError>
    readonly currentOralDailyPlan: (
      userId: UserId,
      pathId: QualificationPathId,
      examAt: DateTime.Utc,
      now: DateTime.Utc,
    ) => Effect.Effect<DailyPlan, StudyWriteError | StudyReadError>
  }
>()('api/modules/oral-study/OralDailyPlanService') {
  static readonly layer = Layer.effect(
    OralDailyPlanService,
    Effect.gen(function* () {
      const oralStudyReader = yield* OralStudyReader
      const oralStudyRepository = yield* OralStudyRepository

      const prepareOralDailyPlan = Effect.fn('OralDailyPlanService.prepareOralDailyPlan')(
        function* (
          userId: UserId,
          pathId: QualificationPathId,
          examAt: DateTime.Utc,
          progress: LearningRoundProgress,
          now: DateTime.Utc,
        ) {
          const studyDay = studyDayOf(now).start
          const frozen = yield* oralStudyReader.dailyPlan(userId, pathId, studyDay)
          const settings = yield* oralStudyReader.dailyPlanSettings(userId, pathId)
          const draft = draftDailyPlan({ now, examAt, progress, settings })

          if (Option.isSome(frozen) || Option.isNone(draft)) {
            return frozen
          }

          yield* oralStudyRepository.createDailyPlan(userId, pathId, draft.value)

          return yield* oralStudyReader.dailyPlan(userId, pathId, studyDay)
        },
      )

      const recordOralDailyPlanAnswer = Effect.fn('OralDailyPlanService.recordOralDailyPlanAnswer')(
        function* (
          userId: UserId,
          pathId: QualificationPathId,
          now: DateTime.Utc,
          coverage: RoundCoverage,
        ) {
          const studyDay = studyDayOf(now).start

          const reachedTarget =
            isCountedPlanAnswer(coverage) &&
            (yield* oralStudyRepository.countDailyPlanAnswer(userId, pathId, studyDay))

          const finishedRound =
            closesPlannedRound(coverage) &&
            (yield* oralStudyRepository.completeDailyPlanRound(userId, pathId, studyDay))

          return reachedTarget || finishedRound
        },
      )

      const currentOralDailyPlan = Effect.fn('OralDailyPlanService.currentOralDailyPlan')(
        function* (
          userId: UserId,
          pathId: QualificationPathId,
          examAt: DateTime.Utc,
          now: DateTime.Utc,
        ) {
          const progress = yield* oralStudyReader.learningRound(userId, pathId)
          const record = yield* prepareOralDailyPlan(userId, pathId, examAt, progress, now)
          const settings = yield* oralStudyReader.dailyPlanSettings(userId, pathId)

          const paceStart = yield* Effect.transposeOption(
            Option.map(record, ({ round, settingsVersion }) =>
              oralStudyReader.firstDailyPlanOfPace(userId, pathId, round, settingsVersion),
            ),
          )

          return dailyPlanOf({
            now,
            examAt,
            record,
            paceStart: Option.flatten(paceStart),
            settings,
          })
        },
      )

      return OralDailyPlanService.of({
        prepareOralDailyPlan,
        recordOralDailyPlanAnswer,
        currentOralDailyPlan,
      })
    }),
  )
}
