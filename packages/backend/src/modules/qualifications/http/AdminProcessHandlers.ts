import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import {
  ChecklistOrderExists,
  ProcessStageCodeExists,
  ProcessStageOrderExists,
} from '@inzpro/api-contracts/modules/admin-process/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  checklistItemRecord,
  processStageRecord,
  stageDateRecord,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as CheckProcessRecordCommand from '../application/CheckProcessRecordCommand.js'
import * as CreateChecklistItemCommand from '../application/CreateChecklistItemCommand.js'
import * as CreateProcessStageCommand from '../application/CreateProcessStageCommand.js'
import * as DeleteStageDateCommand from '../application/DeleteStageDateCommand.js'
import * as EditChecklistItemCommand from '../application/EditChecklistItemCommand.js'
import * as EditProcessStageCommand from '../application/EditProcessStageCommand.js'
import * as GetChamberProcessQuery from '../application/GetChamberProcessQuery.js'
import * as SaveStageDateCommand from '../application/SaveStageDateCommand.js'
import * as AdminProcessRequestMapper from './AdminProcessRequestMapper.js'
import * as AdminProcessResponseMapper from './AdminProcessResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminProcess', handlers =>
  handlers
    .handle('GetChamberProcess', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetChamberProcessQuery.execute({
            actorId: user.id,
            generalChamberId: params.generalChamberId,
          }),
        ),
        Effect.flatMap(
          withContentAssetAddresses(
            ({ stages }) => stages.map(stage => stage.description),
            AdminProcessResponseMapper.toProcessResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('CreateProcessStage', ({ params, payload: { code, ...entry } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateProcessStageCommand.execute({
            actorId: user.id,
            generalChamberId: params.generalChamberId,
            code,
            entry,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ProcessStageCodeTaken: () => Effect.fail(new ProcessStageCodeExists()),
          ProcessStageOrderTaken: () => Effect.fail(new ProcessStageOrderExists()),
        }),
      ),
    )
    .handle('EditProcessStage', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditProcessStageCommand.execute({
            actorId: user.id,
            stageId: params.stageId,
            entry: payload,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ProcessStageOrderTaken: () => Effect.fail(new ProcessStageOrderExists()),
        }),
      ),
    )
    .handle('CheckProcessStage', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckProcessRecordCommand.execute({
            actorId: user.id,
            record: { type: processStageRecord, id: params.stageId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('SaveStageDate', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveStageDateCommand.execute({
            actorId: user.id,
            scope: AdminProcessRequestMapper.stageDateScope(params.stageId, payload),
            entry: AdminProcessRequestMapper.stageDateEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('DeleteStageDate', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DeleteStageDateCommand.execute({ actorId: user.id, dateId: params.dateId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CheckStageDate', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckProcessRecordCommand.execute({
            actorId: user.id,
            record: { type: stageDateRecord, id: params.dateId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CreateChecklistItem', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateChecklistItemCommand.execute({
            actorId: user.id,
            generalChamberId: params.generalChamberId,
            entry: AdminProcessRequestMapper.checklistItemEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ChecklistOrderTaken: () => Effect.fail(new ChecklistOrderExists()),
        }),
      ),
    )
    .handle('EditChecklistItem', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditChecklistItemCommand.execute({
            actorId: user.id,
            itemId: params.itemId,
            entry: AdminProcessRequestMapper.checklistItemEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ChecklistOrderTaken: () => Effect.fail(new ChecklistOrderExists()),
        }),
      ),
    )
    .handle('CheckChecklistItem', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckProcessRecordCommand.execute({
            actorId: user.id,
            record: { type: checklistItemRecord, id: params.itemId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    ),
)
