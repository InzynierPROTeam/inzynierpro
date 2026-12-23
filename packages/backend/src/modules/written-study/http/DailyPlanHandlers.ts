import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '@inzpro/api-contracts/modules/daily-plan/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { targetDatePlanPreference } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import * as SharedDailyPlanResponseMapper from '~backend/modules/learning/http/SharedDailyPlanResponseMapper.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { changeDailyPlanSettings } from '~backend/modules/written-study/application/ChangeDailyPlanSettingsCommand.js'
import { openDailyPlan } from '~backend/modules/written-study/application/OpenDailyPlanCommand.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const dailyPlanHandlers = {
  GetDailyPlan: ({ params }) =>
    Effect.flatMap(CurrentUser, user => openDailyPlan(user.id, params.qualificationPathId)).pipe(
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeDailyPlanSettings: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      changeDailyPlanSettings(user.id, params.qualificationPathId, {
        preference:
          payload.preference.mode === targetDatePlanPreference
            ? {
                mode: payload.preference.mode,
                targetDate: utcIsoDateTimeToDateTimeUtc(payload.preference.targetDate),
              }
            : payload.preference,
        expectedVersion: payload.expectedVersion,
      }),
    ).pipe(
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StaleDailyPlanSettings: () => Effect.fail(new DailyPlanSettingsConflict()),
        InvalidPlanPreference: () => Effect.fail(new InvalidDailyPlanSettings()),
      }),
    ),
} satisfies {
  GetDailyPlan: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetDailyPlan,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetDailyPlan>,
    unknown
  >
  ChangeDailyPlanSettings: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.ChangeDailyPlanSettings,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.Study.endpoints.ChangeDailyPlanSettings
    >,
    unknown
  >
}
