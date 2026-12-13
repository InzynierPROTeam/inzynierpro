import {
  type GetWrittenQuestionRequest,
  type GetWrittenRevisionRequest,
  type ListWrittenPathChangesRequest,
  type ListWrittenQuestionsRequest,
  type ListWrittenRevisionsRequest,
  type ListWrittenWorkItemsRequest,
  getWrittenQuestion,
  getWrittenRevision,
  listWrittenPathChanges,
  listWrittenQuestions,
  listWrittenRevisions,
  listWrittenWorkItems,
} from '@inzpro/api-client/modules/written-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { writtenContentKeys } from './keys.js'

export const listWrittenQuestionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenQuestionsRequest = { query: {} },
) =>
  effectQueryOptions(
    writtenContentKeys.listWrittenQuestions(userId, req),
    listWrittenQuestions(req),
    httpClient,
  )

export const getWrittenQuestionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetWrittenQuestionRequest,
) =>
  effectQueryOptions(
    writtenContentKeys.getWrittenQuestion(userId, req),
    getWrittenQuestion(req),
    httpClient,
  )

export const listWrittenRevisionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenRevisionsRequest,
) =>
  effectQueryOptions(
    writtenContentKeys.listWrittenRevisions(userId, req),
    listWrittenRevisions(req),
    httpClient,
  )

export const getWrittenRevisionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetWrittenRevisionRequest,
) =>
  effectQueryOptions(
    writtenContentKeys.getWrittenRevision(userId, req),
    getWrittenRevision(req),
    httpClient,
  )

export const listWrittenPathChangesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenPathChangesRequest,
) =>
  effectQueryOptions(
    writtenContentKeys.listWrittenPathChanges(userId, req),
    listWrittenPathChanges(req),
    httpClient,
  )

export const listWrittenWorkItemsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListWrittenWorkItemsRequest,
) =>
  effectQueryOptions(
    writtenContentKeys.listWrittenWorkItems(userId, req),
    listWrittenWorkItems(req),
    httpClient,
  )
