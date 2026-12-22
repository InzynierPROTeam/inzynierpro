import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import {
  dailyPlanSettingsConflict,
  invalidDailyPlanSettings,
} from '~backend/modules/daily-plan/http/Errors.js'
import { toDailyPlanDto, toPlanPreference } from '~backend/modules/daily-plan/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { changeDailyPlanSettings } from '~backend/modules/written-study/application/ChangeDailyPlanSettingsCommand.js'
import { openDailyPlan } from '~backend/modules/written-study/application/OpenDailyPlanCommand.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const dailyPlanHandlers = {
  GetDailyPlan: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user => openDailyPlan(user.id, params.qualificationPathId)),
      ),
      Effect.map(toDailyPlanDto),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  ChangeDailyPlanSettings: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          changeDailyPlanSettings(user.id, params.qualificationPathId, {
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
