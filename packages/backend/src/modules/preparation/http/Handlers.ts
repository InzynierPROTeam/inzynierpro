import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { toChamberContactsDto } from '~backend/modules/exam-calendar/http/Mappers.js'
import { toExamSessionOptionDto } from '~backend/modules/exam-calendar/http/Mappers.js'
import { archivePath } from '~backend/modules/preparation/application/ArchivePathCommand.js'
import { changeGoal } from '~backend/modules/preparation/application/ChangeGoalCommand.js'
import { completeOnboarding } from '~backend/modules/preparation/application/CompleteOnboardingCommand.js'
import { extendPath } from '~backend/modules/preparation/application/ExtendPathCommand.js'
import { getGoalHistory } from '~backend/modules/preparation/application/GoalHistoryQuery.js'
import { getGoalOptions } from '~backend/modules/preparation/application/GoalOptionsQuery.js'
import { getMyChamber } from '~backend/modules/preparation/application/MyChamberQuery.js'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'
import { restorePath } from '~backend/modules/preparation/application/RestorePathCommand.js'
import { setDistrictChamber } from '~backend/modules/preparation/application/SetDistrictChamberCommand.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import {
  districtChamberUnavailable,
  goalConflict,
  invalidPathConfiguration,
  pathAccessDenied,
  pathLimitReached,
} from './Errors.js'
import {
  toGoalChange,
  toPathConfiguration,
  toUserExamGoalDto,
  toUserQualificationPathDto,
} from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Preparation', handlers =>
  handlers
    .handle('GetMyChamber', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => getMyChamber(user.id, params.qualificationPathId)),
        ),
        Effect.map(result => ({
          generalChamber: toChamberContactsDto(result.generalChamber),
          districtChamber: Option.match(result.districtChamber, {
            onNone: () => null,
            onSome: toChamberContactsDto,
          }),
        })),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('GetPaths', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            PreparationReader.use(reader => reader.paths(user.id, query)),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toUserQualificationPathDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetPath', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            PreparationReader.use(reader => reader.path(user.id, params.qualificationPathId)),
          ),
        ),
        Effect.map(path => ({
          path: Option.match(path, { onNone: () => null, onSome: toUserQualificationPathDto }),
        })),
      ),
    )
    .handle('CompleteOnboarding', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            completeOnboarding(user.id, toPathConfiguration(payload)),
          ),
        ),
        Effect.catchTags({
          UserPathLimitReached: () => pathLimitReached,
          StalePathConfiguration: () => invalidPathConfiguration,
        }),
      ),
    )
    .handle('ArchivePath', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => archivePath(user.id, params.qualificationPathId)),
        ),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('RestorePath', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => restorePath(user.id, params.qualificationPathId)),
        ),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('ExtendPath', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => extendPath(user.id, params.qualificationPathId)),
        ),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('ChangeGoal', ({ payload, params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            changeGoal(user.id, params.qualificationPathId, toGoalChange(payload)),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          StaleExamGoal: () => goalConflict,
          StalePathConfiguration: () => invalidPathConfiguration,
        }),
      ),
    )
    .handle('SetDistrictChamber', ({ payload, params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            setDistrictChamber(
              user.id,
              params.qualificationPathId,
              Option.fromNullishOr(payload.districtChamberId),
            ),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          DistrictChamberUnavailable: () => districtChamberUnavailable,
        }),
      ),
    )
    .handle('GetGoalHistory', ({ query, params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getGoalHistory(user.id, params.qualificationPathId, query),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toUserExamGoalDto)),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetGoalOptions', ({ query, params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getGoalOptions(user.id, params.qualificationPathId, query),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toExamSessionOptionDto)),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
