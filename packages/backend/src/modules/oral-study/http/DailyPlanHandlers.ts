import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import {
  dailyPlanSettingsConflict,
  invalidDailyPlanSettings,
} from '~backend/modules/daily-plan/http/Errors.js'
import { toDailyPlanDto, toPlanPreference } from '~backend/modules/daily-plan/http/Mappers.js'
import { changeOralDailyPlanSettings } from '~backend/modules/oral-study/application/ChangeOralDailyPlanSettingsCommand.js'
import { openOralDailyPlan } from '~backend/modules/oral-study/application/OpenOralDailyPlanCommand.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const dailyPlanHandlers = {
  GetOralDailyPlan: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user => openOralDailyPlan(user.id, params.qualificationPathId)),
      ),
      Effect.map(toDailyPlanDto),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeOralDailyPlanSettings: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          changeOralDailyPlanSettings(user.id, params.qualificationPathId, {
            preference: toPlanPreference(payload.preference),
            expectedVersion: payload.expectedVersion,
          }),
        ),
      ),
      Effect.map(toDailyPlanDto),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StaleDailyPlanSettings: () => dailyPlanSettingsConflict,
        InvalidPlanPreference: () => invalidDailyPlanSettings,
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
