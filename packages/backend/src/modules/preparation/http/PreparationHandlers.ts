import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  GoalConflict,
  InvalidPathConfiguration,
  PathAccessDenied,
  PathLimitReached,
} from '@inzpro/api-contracts/modules/preparation/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import * as SharedChamberContactsResponseMapper from '~backend/modules/qualifications/http/SharedChamberContactsResponseMapper.js'
import * as SharedExamSessionResponseMapper from '~backend/modules/qualifications/http/SharedExamSessionResponseMapper.js'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ArchivePathCommand from '../application/ArchivePathCommand.js'
import * as ChangeGoalCommand from '../application/ChangeGoalCommand.js'
import * as CompleteOnboardingCommand from '../application/CompleteOnboardingCommand.js'
import * as ExtendPathCommand from '../application/ExtendPathCommand.js'
import * as GetGoalHistoryQuery from '../application/GetGoalHistoryQuery.js'
import * as GetGoalOptionsQuery from '../application/GetGoalOptionsQuery.js'
import * as GetMyChamberQuery from '../application/GetMyChamberQuery.js'
import { PathReader } from '../application/ports/PathReader.js'
import * as RestorePathCommand from '../application/RestorePathCommand.js'
import * as SetDistrictChamberCommand from '../application/SetDistrictChamberCommand.js'
import * as PreparationResponseMapper from './PreparationResponseMapper.js'

const toOptionalDate = (value: Parameters<typeof utcIsoDateTimeToDateTimeUtc>[0] | null) =>
  Option.map(Option.fromNullishOr(value), utcIsoDateTimeToDateTimeUtc)

export const layer = HttpApiBuilder.group(ServerApi, 'Preparation', handlers =>
  handlers
    .handle('GetMyChamber', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetMyChamberQuery.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.map(({ generalChamber, districtChamber }) => ({
          generalChamber: SharedChamberContactsResponseMapper.toResponse(generalChamber),
          districtChamber: Option.getOrNull(
            Option.map(districtChamber, SharedChamberContactsResponseMapper.toResponse),
          ),
        })),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('GetPaths', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => PathReader.use(reader => reader.page(user.id, query))),
        Effect.map(page => mapCursorPage(page, PreparationResponseMapper.toPathResponse)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetPath', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PathReader.use(reader => reader.find(user.id, params.qualificationPathId)),
        ),
        Effect.map(path => ({
          path: Option.getOrNull(Option.map(path, PreparationResponseMapper.toPathResponse)),
        })),
      ),
    )
    .handle('CompleteOnboarding', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CompleteOnboardingCommand.execute({
            userId: user.id,
            configuration: { ...payload, oralExamDate: toOptionalDate(payload.oralExamDate) },
          }),
        ),
        Effect.catchTags({
          UserPathLimitReached: () => Effect.fail(new PathLimitReached()),
          StalePathConfiguration: () => Effect.fail(new InvalidPathConfiguration()),
        }),
      ),
    )
    .handle('ArchivePath', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ArchivePathCommand.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('RestorePath', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RestorePathCommand.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('ExtendPath', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ExtendPathCommand.execute({ userId: user.id, pathId: params.qualificationPathId }),
        ),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('ChangeGoal', ({ payload, params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ChangeGoalCommand.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            change: { ...payload, oralExamDate: toOptionalDate(payload.oralExamDate) },
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          StaleExamGoal: () => Effect.fail(new GoalConflict()),
          StalePathConfiguration: () => Effect.fail(new InvalidPathConfiguration()),
        }),
      ),
    )
    .handle('SetDistrictChamber', ({ payload, params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetDistrictChamberCommand.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            districtChamberId: Option.fromNullishOr(payload.districtChamberId),
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          DistrictChamberUnavailable: () =>
            Effect.fail(
              new InvalidPathConfiguration({
                message: 'This district chamber is unavailable for the path.',
              }),
            ),
        }),
      ),
    )
    .handle('GetGoalHistory', ({ query, params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetGoalHistoryQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            page: query,
          }),
        ),
        Effect.map(page => mapCursorPage(page, PreparationResponseMapper.toGoalResponse)),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetGoalOptions', ({ query, params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetGoalOptionsQuery.execute({
            userId: user.id,
            pathId: params.qualificationPathId,
            page: query,
          }),
        ),
        Effect.map(page => mapCursorPage(page, SharedExamSessionResponseMapper.toResponse)),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)
