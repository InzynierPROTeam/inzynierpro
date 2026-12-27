import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ChamberRecordNotFound,
  ChamberRecordUsed,
  DistrictChamberCodeExists,
  DistrictChamberOrderExists,
} from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CheckDistrictChamberCommand from '../application/CheckDistrictChamberCommand.js'
import * as CheckExamSessionCommand from '../application/CheckExamSessionCommand.js'
import * as CreateDistrictChamberCommand from '../application/CreateDistrictChamberCommand.js'
import * as CreateExamSessionCommand from '../application/CreateExamSessionCommand.js'
import * as DeleteDistrictChamberCommand from '../application/DeleteDistrictChamberCommand.js'
import * as DeleteExamSessionCommand from '../application/DeleteExamSessionCommand.js'
import * as EditDistrictChamberCommand from '../application/EditDistrictChamberCommand.js'
import * as GetManagedChambersQuery from '../application/GetManagedChambersQuery.js'
import * as AdminChambersRequestMapper from './AdminChambersRequestMapper.js'
import * as AdminChambersResponseMapper from './AdminChambersResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminChambers', handlers =>
  handlers
    .handle('GetManagedChambers', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => GetManagedChambersQuery.execute(user.id)),
        Effect.map(AdminChambersResponseMapper.toManagedChambersResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('CreateExamSession', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateExamSessionCommand.execute({
            actorId: user.id,
            generalChamberId: payload.generalChamberId,
            entry: AdminChambersRequestMapper.examSessionEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('DeleteExamSession', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DeleteExamSessionCommand.execute({ actorId: user.id, sessionId: params.sessionId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ChamberRecordInUse: () => Effect.fail(new ChamberRecordUsed()),
        }),
      ),
    )
    .handle('CheckExamSession', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckExamSessionCommand.execute({ actorId: user.id, sessionId: params.sessionId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CheckDistrictChamber', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckDistrictChamberCommand.execute({
            actorId: user.id,
            districtChamberId: params.districtChamberId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CreateDistrictChamber', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateDistrictChamberCommand.execute({
            actorId: user.id,
            ...AdminChambersRequestMapper.newDistrictChamber(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          DistrictChamberCodeTaken: () => Effect.fail(new DistrictChamberCodeExists()),
          DistrictChamberOrderTaken: () => Effect.fail(new DistrictChamberOrderExists()),
        }),
      ),
    )
    .handle('EditDistrictChamber', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditDistrictChamberCommand.execute({
            actorId: user.id,
            districtChamberId: params.districtChamberId,
            entry: payload,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          DistrictChamberOrderTaken: () => Effect.fail(new DistrictChamberOrderExists()),
        }),
      ),
    )
    .handle('DeleteDistrictChamber', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DeleteDistrictChamberCommand.execute({
            actorId: user.id,
            districtChamberId: params.districtChamberId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ChamberRecordInUse: () => Effect.fail(new ChamberRecordUsed()),
        }),
      ),
    ),
)
