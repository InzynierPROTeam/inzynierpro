import {
  dailyCountPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { DailyPlanRepository } from '../../application/ports/DailyPlanRepository.js'
import {
  type DailyPlanSettings,
  defaultDailyPlanSettings,
  type PlanPreference,
} from '../../domain/DailyPlan.js'
import { makeDailyPlanStatements, type settingsSelection } from './DailyPlanStatements.js'

const preferenceOf = ({
  mode,
  targetDate,
  dailyQuestionCount,
}: typeof settingsSelection.Result.Type): PlanPreference => {
  if (mode === targetDatePlanPreference && Option.isSome(targetDate)) {
    return { mode, targetDate: targetDate.value }
  }

  if (mode === dailyCountPlanPreference && Option.isSome(dailyQuestionCount)) {
    return { mode, dailyQuestionCount: dailyQuestionCount.value }
  }

  return defaultDailyPlanSettings.preference
}

const settingsOf = (row: typeof settingsSelection.Result.Type): DailyPlanSettings => ({
  version: row.version,
  preference: preferenceOf(row),
})

export const layer = Layer.effect(
  DailyPlanRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeDailyPlanStatements(sql)
    const wrap = InfrastructureError.wrap('DailyPlanRepository')

    return DailyPlanRepository.of({
      findPlan: Effect.fn('SqlDailyPlanRepository.findPlan')(
        (key, studyDay) => statements.findPlan({ ...key, studyDay }),
        wrap,
      ),
      findFirstPlanOfPace: Effect.fn('SqlDailyPlanRepository.findFirstPlanOfPace')(
        (key, round, settingsVersion) =>
          statements.findFirstPlanOfPace({ ...key, round, settingsVersion }),
        wrap,
      ),
      findSettings: Effect.fn('SqlDailyPlanRepository.findSettings')(
        key => Effect.map(statements.findSettings(key), Option.map(settingsOf)),
        wrap,
      ),
      createPlan: Effect.fn('SqlDailyPlanRepository.createPlan')(
        (key, plan) =>
          statements.createPlan({
            userId: key.userId,
            qualificationPathId: key.pathId,
            examPart: key.part,
            studyDay: plan.studyDay,
            roundNumber: plan.round,
            targetDate: plan.targetDate,
            remainingQuestionCount: plan.remainingQuestionCount,
            targetQuestionCount: plan.targetQuestionCount,
            planSettingsVersion: plan.settingsVersion,
          }),
        wrap,
      ),
      replan: Effect.fn('SqlDailyPlanRepository.replan')(
        (key, plan) =>
          statements.replan({
            ...key,
            studyDay: plan.studyDay,
            targetDate: plan.targetDate,
            targetQuestionCount: plan.targetQuestionCount,
            planSettingsVersion: plan.settingsVersion,
          }),
        wrap,
      ),
      addSettings: Effect.fn('SqlDailyPlanRepository.addSettings')(
        (key, { version, preference }) =>
          statements.addSettings({
            userId: key.userId,
            qualificationPathId: key.pathId,
            examPart: key.part,
            version,
            mode: preference.mode,
            targetDate:
              preference.mode === targetDatePlanPreference
                ? Option.some(preference.targetDate)
                : Option.none(),
            dailyQuestionCount:
              preference.mode === dailyCountPlanPreference
                ? Option.some(preference.dailyQuestionCount)
                : Option.none(),
          }),
        wrap,
      ),
      countAnswer: Effect.fn('SqlDailyPlanRepository.countAnswer')(
        (key, studyDay) => statements.countAnswer({ ...key, studyDay }),
        wrap,
      ),
      completeRound: Effect.fn('SqlDailyPlanRepository.completeRound')(
        (key, studyDay, completedAt) => statements.completeRound({ ...key, studyDay, completedAt }),
        wrap,
      ),
      deletePath: Effect.fn('SqlDailyPlanRepository.deletePath')(function* (key) {
        yield* statements.deletePlans(key)
        yield* statements.deleteSettings(key)
      }, wrap),
    })
  }),
)
