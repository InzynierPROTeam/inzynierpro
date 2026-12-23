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
import { changeOralDailyPlanSettings } from '~backend/modules/oral-study/application/ChangeOralDailyPlanSettingsCommand.js'
import { openOralDailyPlan } from '~backend/modules/oral-study/application/OpenOralDailyPlanCommand.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const dailyPlanHandlers = {
  GetOralDailyPlan: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      openOralDailyPlan(user.id, params.qualificationPathId),
    ).pipe(
      Effect.map(SharedDailyPlanResponseMapper.toResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeOralDailyPlanSettings: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      changeOralDailyPlanSettings(user.id, params.qualificationPathId, {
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
  GetOralDailyPlan: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralDailyPlan,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralDailyPlan>,
    unknown
  >
  ChangeOralDailyPlanSettings: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.ChangeOralDailyPlanSettings,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.ChangeOralDailyPlanSettings
    >,
    unknown
  >
}
