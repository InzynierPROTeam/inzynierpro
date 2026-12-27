import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import {
  ChamberRecordNotFound,
  ChamberRecordUsed,
  DistrictChamberCodeExists,
  DistrictChamberOrderExists,
} from './errors.js'
import {
  DistrictChamberParams,
  DistrictChamberPayload,
  ExamSessionParams,
  ExamSessionPayload,
  NewDistrictChamberPayload,
  NewExamSessionPayload,
} from './requests.js'
import { CreatedDistrictChamber, CreatedExamSession, ManagedChambers } from './responses.js'

export const GetManagedChambersEndpoint = HttpApiEndpoint.get('GetManagedChambers', '/', {
  success: ManagedChambers,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const CreateExamSessionEndpoint = HttpApiEndpoint.post('CreateExamSession', '/sessions', {
  payload: NewExamSessionPayload,
  success: CreatedExamSession,
  error: [...staffOperationErrors, ChamberRecordNotFound],
}).middleware(AccountWriteLimit)

export const DeleteExamSessionEndpoint = HttpApiEndpoint.delete(
  'DeleteExamSession',
  '/sessions/:sessionId',
  {
    params: ExamSessionParams,
    error: [...staffOperationErrors, ChamberRecordNotFound, ChamberRecordUsed],
  },
).middleware(AccountWriteLimit)

export const CheckExamSessionEndpoint = HttpApiEndpoint.post(
  'CheckExamSession',
  '/sessions/:sessionId/check',
  {
    params: ExamSessionParams,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const CheckDistrictChamberEndpoint = HttpApiEndpoint.post(
  'CheckDistrictChamber',
  '/district-chambers/:districtChamberId/check',
  {
    params: DistrictChamberParams,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const CreateDistrictChamberEndpoint = HttpApiEndpoint.post(
  'CreateDistrictChamber',
  '/district-chambers',
  {
    payload: NewDistrictChamberPayload,
    success: CreatedDistrictChamber,
    error: [
      ...staffOperationErrors,
      ChamberRecordNotFound,
      DistrictChamberCodeExists,
      DistrictChamberOrderExists,
    ],
  },
).middleware(AccountWriteLimit)

export const EditDistrictChamberEndpoint = HttpApiEndpoint.put(
  'EditDistrictChamber',
  '/district-chambers/:districtChamberId',
  {
    params: DistrictChamberParams,
    payload: DistrictChamberPayload,
    error: [...staffOperationErrors, ChamberRecordNotFound, DistrictChamberOrderExists],
  },
).middleware(AccountWriteLimit)

export const DeleteDistrictChamberEndpoint = HttpApiEndpoint.delete(
  'DeleteDistrictChamber',
  '/district-chambers/:districtChamberId',
  {
    params: DistrictChamberParams,
    error: [...staffOperationErrors, ChamberRecordNotFound, ChamberRecordUsed],
  },
).middleware(AccountWriteLimit)

export const AdminChambersApi = HttpApiGroup.make('AdminChambers')
  .add(GetManagedChambersEndpoint)
  .add(CreateExamSessionEndpoint)
  .add(DeleteExamSessionEndpoint)
  .add(CheckExamSessionEndpoint)
  .add(CheckDistrictChamberEndpoint)
  .add(CreateDistrictChamberEndpoint)
  .add(EditDistrictChamberEndpoint)
  .add(DeleteDistrictChamberEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chambers')

export const EditExamSessionEndpoint = HttpApiEndpoint.put(
  'EditExamSession',
  '/sessions/:sessionId',
  {
    params: ExamSessionParams,
    payload: ExamSessionPayload,
    error: [...staffOperationErrors, ChamberRecordNotFound],
  },
).middleware(AccountWriteLimit)

export const AdminExamDatesApi = HttpApiGroup.make('AdminExamDates')
  .add(EditExamSessionEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chambers')
