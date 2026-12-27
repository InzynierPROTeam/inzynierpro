import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { ChamberRecordNotFound } from '~api-contracts/modules/admin-chambers/errors.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import { ChecklistOrderExists, ProcessStageCodeExists, ProcessStageOrderExists } from './errors.js'
import {
  ChecklistItemParams,
  ChecklistItemPayload,
  GeneralChamberParams,
  NewProcessStagePayload,
  ProcessStagePayload,
  StageDateParams,
  StageDatePayload,
  StageParams,
} from './requests.js'
import {
  CreatedChecklistItem,
  CreatedProcessStage,
  ManagedProcess,
  SavedStageDate,
} from './responses.js'

export const GetChamberProcessEndpoint = HttpApiEndpoint.get(
  'GetChamberProcess',
  '/:generalChamberId',
  {
    params: GeneralChamberParams,
    success: ManagedProcess,
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const CreateProcessStageEndpoint = HttpApiEndpoint.post(
  'CreateProcessStage',
  '/:generalChamberId/stages',
  {
    params: GeneralChamberParams,
    payload: NewProcessStagePayload,
    success: CreatedProcessStage,
    error: [
      ...staffOperationErrors,
      ChamberRecordNotFound,
      ProcessStageCodeExists,
      ProcessStageOrderExists,
    ],
  },
).middleware(AccountWriteLimit)

export const EditProcessStageEndpoint = HttpApiEndpoint.put(
  'EditProcessStage',
  '/stages/:stageId',
  {
    params: StageParams,
    payload: ProcessStagePayload,
    error: [...staffOperationErrors, ChamberRecordNotFound, ProcessStageOrderExists],
  },
).middleware(AccountWriteLimit)

export const CheckProcessStageEndpoint = HttpApiEndpoint.post(
  'CheckProcessStage',
  '/stages/:stageId/check',
  {
    params: StageParams,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const SaveStageDateEndpoint = HttpApiEndpoint.put(
  'SaveStageDate',
  '/stages/:stageId/dates',
  {
    params: StageParams,
    payload: StageDatePayload,
    success: SavedStageDate,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const DeleteStageDateEndpoint = HttpApiEndpoint.delete('DeleteStageDate', '/dates/:dateId', {
  params: StageDateParams,
  error: [...staffOperationErrors, ChamberRecordNotFound],
}).middleware(AccountWriteLimit)

export const CheckStageDateEndpoint = HttpApiEndpoint.post(
  'CheckStageDate',
  '/dates/:dateId/check',
  {
    params: StageDateParams,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const CreateChecklistItemEndpoint = HttpApiEndpoint.post(
  'CreateChecklistItem',
  '/:generalChamberId/checklist-items',
  {
    params: GeneralChamberParams,
    payload: ChecklistItemPayload,
    success: CreatedChecklistItem,
    error: [...staffOperationErrors, ChamberRecordNotFound, ChecklistOrderExists],
  },
).middleware(AccountWriteLimit)

export const EditChecklistItemEndpoint = HttpApiEndpoint.put(
  'EditChecklistItem',
  '/checklist-items/:itemId',
  {
    params: ChecklistItemParams,
    payload: ChecklistItemPayload,
    error: [...staffOperationErrors, ChamberRecordNotFound, ChecklistOrderExists],
  },
).middleware(AccountWriteLimit)

export const CheckChecklistItemEndpoint = HttpApiEndpoint.post(
  'CheckChecklistItem',
  '/checklist-items/:itemId/check',
  {
    params: ChecklistItemParams,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const AdminProcessApi = HttpApiGroup.make('AdminProcess')
  .add(GetChamberProcessEndpoint)
  .add(CreateProcessStageEndpoint)
  .add(EditProcessStageEndpoint)
  .add(CheckProcessStageEndpoint)
  .add(SaveStageDateEndpoint)
  .add(DeleteStageDateEndpoint)
  .add(CheckStageDateEndpoint)
  .add(CreateChecklistItemEndpoint)
  .add(EditChecklistItemEndpoint)
  .add(CheckChecklistItemEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chambers/process')
