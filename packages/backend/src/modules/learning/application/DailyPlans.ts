import { Context, type DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type DailyPlan,
  type DailyPlanRecord,
  type DailyPlanSettingsChange,
  defaultDailyPlanSettings,
} from '../domain/DailyPlan.js'
import type { InvalidPlanPreference, StaleDailyPlanSettings } from '../domain/DailyPlanErrors.js'
import * as DailyPlanPolicy from '../domain/DailyPlanPolicy.js'
import type { RoundCoverage } from '../domain/DailyPlanPolicy.js'
import type { LearningRoundProgress } from '../domain/LearningRound.js'
import { studyDayOf } from '../domain/StudyDay.js'
import { type DailyPlanKey, DailyPlanRepository } from './ports/DailyPlanRepository.js'

type Today = DailyPlanKey & {
  readonly examAt: DateTime.Utc
  readonly now: DateTime.Utc
}

type TodayOfRound = Today & { readonly progress: LearningRoundProgress }

export class DailyPlans extends Context.Service<
  DailyPlans,
  {
    readonly freeze: (
      input: TodayOfRound,
    ) => Effect.Effect<Option.Option<DailyPlanRecord>, InfrastructureError>
    readonly open: (input: TodayOfRound) => Effect.Effect<DailyPlan, InfrastructureError>
    readonly recordAnswer: (
      input: DailyPlanKey & { readonly now: DateTime.Utc; readonly coverage: RoundCoverage },
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly changeSettings: (
      input: Today & { readonly change: DailyPlanSettingsChange },
    ) => Effect.Effect<void, StaleDailyPlanSettings | InvalidPlanPreference | InfrastructureError>
    readonly reset: (key: DailyPlanKey) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning/DailyPlans') {
  static readonly layer = Layer.effect(
    DailyPlans,
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository

      const settingsOf = (key: DailyPlanKey) =>
        dailyPlanRepository
          .findSettings(key)
          .pipe(Effect.map(Option.getOrElse(() => defaultDailyPlanSettings)))

      const freeze = Effect.fn('Learning.DailyPlans.freeze')(function* (input: TodayOfRound) {
        const studyDay = studyDayOf(input.now).start
        const frozen = yield* dailyPlanRepository.findPlan(input, studyDay)

        if (Option.isSome(frozen)) {
          return frozen
        }

        const draft = DailyPlanPolicy.draftDailyPlan({
          ...input,
          settings: yield* settingsOf(input),
        })

        if (Option.isNone(draft)) {
          return frozen
        }

        yield* dailyPlanRepository.createPlan(input, draft.value)

        return yield* dailyPlanRepository.findPlan(input, studyDay)
      })

      return DailyPlans.of({
        freeze,
        open: Effect.fn('Learning.DailyPlans.open')(function* (input) {
          const record = yield* freeze(input)
          const settings = yield* settingsOf(input)

          const paceStart = Option.isSome(record)
            ? yield* dailyPlanRepository.findFirstPlanOfPace(
                input,
                record.value.round,
                record.value.settingsVersion,
              )
            : record

          return DailyPlanPolicy.dailyPlanOf({ ...input, record, paceStart, settings })
        }),
        recordAnswer: Effect.fn('Learning.DailyPlans.recordAnswer')(function* (input) {
          const studyDay = studyDayOf(input.now).start

          const counted = DailyPlanPolicy.isCountedPlanAnswer(input.coverage)
            ? yield* dailyPlanRepository.countAnswer(input, studyDay)
            : Option.none()

          const closed = DailyPlanPolicy.closesPlannedRound(input.coverage)
            ? yield* dailyPlanRepository.completeRound(input, studyDay, input.now)
            : Option.none()

          return (
            Option.exists(counted, DailyPlanPolicy.reachesPlanTarget) ||
            Option.exists(closed, DailyPlanPolicy.closesRoundShortOfTarget)
          )
        }),
        changeSettings: Effect.fn('Learning.DailyPlans.changeSettings')(function* (input) {
          const changed = yield* DailyPlanPolicy.changedDailyPlanSettings({
            now: input.now,
            examAt: input.examAt,
            current: yield* settingsOf(input),
            ...input.change,
          })

          if (Option.isNone(changed)) {
            return
          }

          const settings = changed.value
          yield* dailyPlanRepository.addSettings(input, settings)

          const today = yield* dailyPlanRepository.findPlan(input, studyDayOf(input.now).start)

          const replanned = Option.flatMap(today, record =>
            DailyPlanPolicy.replanDailyPlan({
              now: input.now,
              examAt: input.examAt,
              record,
              settings,
            }),
          )

          if (Option.isSome(replanned)) {
            yield* dailyPlanRepository.replan(input, replanned.value)
          }
        }),
        reset: Effect.fn('Learning.DailyPlans.reset')(key => dailyPlanRepository.deletePath(key)),
      })
    }),
  )
}
