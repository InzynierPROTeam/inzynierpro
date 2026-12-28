import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { ChamberRecordNotFound } from '~api-contracts/modules/admin-chambers/errors.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { WorkConflict } from '~api-contracts/modules/work-items/errors.js'

import { ChamberUpdateOutdated } from './errors.js'
import { ChamberUpdateParams } from './requests.js'
import { ChamberUpdateProposal } from './responses.js'

export const GetChamberUpdateProposalEndpoint = HttpApiEndpoint.get(
  'GetChamberUpdateProposal',
  '/:itemId',
  {
    params: ChamberUpdateParams,
    success: Schema.NullOr(ChamberUpdateProposal),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const ApplyChamberUpdateEndpoint = HttpApiEndpoint.post(
  'ApplyChamberUpdate',
  '/:itemId/apply',
  {
    params: ChamberUpdateParams,
    error: [...staffOperationErrors, ChamberRecordNotFound, ChamberUpdateOutdated, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const RejectChamberUpdateEndpoint = HttpApiEndpoint.post(
  'RejectChamberUpdate',
  '/:itemId/reject',
  {
    params: ChamberUpdateParams,
    error: [...staffOperationErrors, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const ChamberUpdatesApi = HttpApiGroup.make('ChamberUpdates')
  .add(GetChamberUpdateProposalEndpoint)
  .add(ApplyChamberUpdateEndpoint)
  .add(RejectChamberUpdateEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chamber-updates')
