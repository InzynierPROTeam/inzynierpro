import {
  dailyCountPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import {
  type DailyPlanSettings,
  defaultDailyPlanSettings,
} from '~backend/modules/daily-plan/domain/DailyPlanModel.js'
import type { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { type dailyPlanSettings, makeDailyPlanStatements } from './DailyPlanStatements.js'

type DailyPlanReader = Pick<
  StudyReader['Service'],
  'dailyPlan' | 'firstDailyPlanOfPace' | 'dailyPlanSettings'
>

const settingsOf = (row: typeof dailyPlanSettings.Result.Type): DailyPlanSettings => {
  if (row.mode === targetDatePlanPreference && Option.isSome(row.targetDate)) {
    return {
      version: row.version,
      preference: { mode: row.mode, targetDate: row.targetDate.value },
    }
  }

  if (row.mode === dailyCountPlanPreference && Option.isSome(row.dailyQuestionCount)) {
    return {
      version: row.version,
      preference: { mode: row.mode, dailyQuestionCount: row.dailyQuestionCount.value },
    }
  }

  return { version: row.version, preference: defaultDailyPlanSettings.preference }
}

export const writtenDailyPlanReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeDailyPlanStatements(sql)

  return {
    dailyPlan: Effect.fn('StudyReader.dailyPlan')(
      (userId, pathId, studyDay) => statements.findPlan({ userId, pathId, studyDay }),
      InfrastructureError.wrap('StudyReader'),
    ),
    firstDailyPlanOfPace: Effect.fn('StudyReader.firstDailyPlanOfPace')(
      (userId, pathId, round, settingsVersion) =>
        statements.findFirstPlanOfPace({ userId, pathId, round, settingsVersion }),
      InfrastructureError.wrap('StudyReader'),
    ),
    dailyPlanSettings: Effect.fn('StudyReader.dailyPlanSettings')(function* (userId, pathId) {
      const settings = yield* statements.findSettings({ userId, pathId })

      return Option.match(settings, {
        onNone: () => defaultDailyPlanSettings,
        onSome: settingsOf,
      })
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies DailyPlanReader
})
