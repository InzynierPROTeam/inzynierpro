import {
  type ListKnowledgeChecksRequest,
  type ListOralKnowledgeChecksRequest,
  type ListKnowledgeCheckRevisionsRequest,
  listKnowledgeCheckRevisions,
  listKnowledgeChecks,
  listOralKnowledgeChecks,
} from '@inzpro/api-client/modules/knowledge-check-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { knowledgeCheckContentKeys } from './keys.js'

export const listKnowledgeChecksQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListKnowledgeChecksRequest,
) =>
  effectQueryOptions(
    knowledgeCheckContentKeys.listKnowledgeChecks(userId, req),
    listKnowledgeChecks(req),
    httpClient,
  )

export const listOralKnowledgeChecksQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralKnowledgeChecksRequest,
) =>
  effectQueryOptions(
    knowledgeCheckContentKeys.listOralKnowledgeChecks(userId, req),
    listOralKnowledgeChecks(req),
    httpClient,
  )

export const listKnowledgeCheckRevisionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListKnowledgeCheckRevisionsRequest,
) =>
  effectQueryOptions(
    knowledgeCheckContentKeys.listKnowledgeCheckRevisions(userId, req),
    listKnowledgeCheckRevisions(req),
    httpClient,
  )
