import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import {
  dailyPlanSettingsConflict,
  invalidDailyPlanSettings,
} from '~backend/modules/daily-plan/http/Errors.js'
import { toDailyPlanDto, toPlanPreference } from '~backend/modules/daily-plan/http/Mappers.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { failStudyRead, failStudyWrite } from '~backend/modules/learning/http/Errors.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { changeDailyPlanSettings } from '~backend/modules/written-study/application/ChangeDailyPlanSettingsCommand.js'
import { openDailyPlan } from '~backend/modules/written-study/application/OpenDailyPlanCommand.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

export const dailyPlanHandlers = {
  GetDailyPlan: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user => openDailyPlan(user.id, params.qualificationPathId)),
      ),
      Effect.map(toDailyPlanDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        TransactionError: failTransaction,
      }),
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
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StaleDailyPlanSettings: () => dailyPlanSettingsConflict,
        InvalidPlanPreference: () => invalidDailyPlanSettings,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        TransactionError: failTransaction,
      }),
    ),
} satisfies {
  GetDailyPlan: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetDailyPlan,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetDailyPlan>,
    unknown
  >
  ChangeDailyPlanSettings: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.ChangeDailyPlanSettings,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.ChangeDailyPlanSettings>,
    unknown
  >
}
