import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import { CompatibilityFlagNotFound } from './errors.js'
import { ContentProposalParams } from './requests.js'
import { ContentProposal } from './responses.js'

export const GetContentProposalEndpoint = HttpApiEndpoint.get(
  'GetContentProposal',
  '/:revisionId',
  {
    params: ContentProposalParams,
    success: Schema.NullOr(ContentProposal),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const ClearCompatibilityFlagEndpoint = HttpApiEndpoint.post(
  'ClearCompatibilityFlag',
  '/:revisionId/compatibility',
  {
    params: ContentProposalParams,
    error: [...staffOperationErrors, CompatibilityFlagNotFound],
  },
).middleware(AccountWriteLimit)

export const ContentProposalsApi = HttpApiGroup.make('ContentProposals')
  .add(GetContentProposalEndpoint)
  .add(ClearCompatibilityFlagEndpoint)
  .middleware(Authentication)
  .prefix('/admin/content-proposals')
