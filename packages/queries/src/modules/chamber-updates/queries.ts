import {
  getChamberUpdateProposal,
  type GetChamberUpdateProposalRequest,
} from '@inzpro/api-client/modules/chamber-updates'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { chamberUpdatesKeys } from './keys.js'

export const chamberUpdateProposalQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetChamberUpdateProposalRequest,
) =>
  effectQueryOptions(
    chamberUpdatesKeys.proposal(userId, req),
    getChamberUpdateProposal(req),
    httpClient,
  )
