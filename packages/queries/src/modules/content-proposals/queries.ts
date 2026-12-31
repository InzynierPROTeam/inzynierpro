import {
  listImageRequests,
  type ListImageRequestsRequest,
  getContentProposal,
  type GetContentProposalRequest,
} from '@inzpro/api-client/modules/content-proposals'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { contentProposalsKeys } from './keys.js'

export const contentProposalQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetContentProposalRequest,
) =>
  effectQueryOptions(
    contentProposalsKeys.proposal(userId, req),
    getContentProposal(req),
    httpClient,
  )

export const imageRequestsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListImageRequestsRequest,
) =>
  effectQueryOptions(contentProposalsKeys.images(userId, req), listImageRequests(req), httpClient)
