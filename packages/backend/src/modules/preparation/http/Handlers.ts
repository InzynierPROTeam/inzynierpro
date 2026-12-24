import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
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
import * as SharedChamberContactsResponseMapper from '~backend/modules/qualifications/http/SharedChamberContactsResponseMapper.js'
import * as SharedExamSessionResponseMapper from '~backend/modules/qualifications/http/SharedExamSessionResponseMapper.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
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
      Effect.flatMap(CurrentUser, user => getMyChamber(user.id, params.qualificationPathId)).pipe(
        Effect.map(result => ({
          generalChamber: SharedChamberContactsResponseMapper.toResponse(result.generalChamber),
          districtChamber: Option.match(result.districtChamber, {
            onNone: () => null,
            onSome: SharedChamberContactsResponseMapper.toResponse,
          }),
        })),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('GetPaths', ({ query }) =>
      Effect.flatMap(CurrentUser, user =>
        PreparationReader.use(reader => reader.paths(user.id, query)),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toUserQualificationPathDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetPath', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        PreparationReader.use(reader => reader.path(user.id, params.qualificationPathId)),
      ).pipe(
        Effect.map(path => ({
          path: Option.match(path, { onNone: () => null, onSome: toUserQualificationPathDto }),
        })),
      ),
    )
    .handle('CompleteOnboarding', ({ payload }) =>
      Effect.flatMap(CurrentUser, user =>
        completeOnboarding(user.id, toPathConfiguration(payload)),
      ).pipe(
        Effect.catchTags({
          UserPathLimitReached: () => pathLimitReached,
          StalePathConfiguration: () => invalidPathConfiguration,
        }),
      ),
    )
    .handle('ArchivePath', ({ params }) =>
      Effect.flatMap(CurrentUser, user => archivePath(user.id, params.qualificationPathId)).pipe(
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('RestorePath', ({ params }) =>
      Effect.flatMap(CurrentUser, user => restorePath(user.id, params.qualificationPathId)).pipe(
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('ExtendPath', ({ params }) =>
      Effect.flatMap(CurrentUser, user => extendPath(user.id, params.qualificationPathId)).pipe(
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('ChangeGoal', ({ payload, params }) =>
      Effect.flatMap(CurrentUser, user =>
        changeGoal(user.id, params.qualificationPathId, toGoalChange(payload)),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          StaleExamGoal: () => goalConflict,
          StalePathConfiguration: () => invalidPathConfiguration,
        }),
      ),
    )
    .handle('SetDistrictChamber', ({ payload, params }) =>
      Effect.flatMap(CurrentUser, user =>
        setDistrictChamber(
          user.id,
          params.qualificationPathId,
          Option.fromNullishOr(payload.districtChamberId),
        ),
      ).pipe(
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          DistrictChamberUnavailable: () => districtChamberUnavailable,
        }),
      ),
    )
    .handle('GetGoalHistory', ({ query, params }) =>
      Effect.flatMap(CurrentUser, user =>
        getGoalHistory(user.id, params.qualificationPathId, query),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toUserExamGoalDto)),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetGoalOptions', ({ query, params }) =>
      Effect.flatMap(CurrentUser, user =>
        getGoalOptions(user.id, params.qualificationPathId, query),
      ).pipe(
        Effect.map(page => mapCursorPage(page, SharedExamSessionResponseMapper.toResponse)),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
