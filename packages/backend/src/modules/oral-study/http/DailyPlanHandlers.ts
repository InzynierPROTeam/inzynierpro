import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { failTransaction } from '~backend/database/Transaction.js'
import {
  dailyPlanSettingsConflict,
  invalidDailyPlanSettings,
} from '~backend/modules/daily-plan/http/Errors.js'
import { toDailyPlanDto, toPlanPreference } from '~backend/modules/daily-plan/http/Mappers.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { failStudyRead, failStudyWrite } from '~backend/modules/learning/http/Errors.js'
import { changeOralDailyPlanSettings } from '~backend/modules/oral-study/application/ChangeOralDailyPlanSettingsCommand.js'
import { openOralDailyPlan } from '~backend/modules/oral-study/application/OpenOralDailyPlanCommand.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'

export const dailyPlanHandlers = {
  GetOralDailyPlan: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user => openOralDailyPlan(user.id, params.qualificationPathId)),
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
  GetOralDailyPlan: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralDailyPlan,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralDailyPlan>,
    unknown
  >
  ChangeOralDailyPlanSettings: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.ChangeOralDailyPlanSettings,
    HttpApiEndpoint.MiddlewareError<
      typeof Api.groups.OralStudy.endpoints.ChangeOralDailyPlanSettings
    >,
    unknown
  >
}
