import {
  type GetOralQuestionRequest,
  type GetOralRevisionRequest,
  type ListOralCategoriesRequest,
  type ListOralChambersRequest,
  type ListOralQuestionsRequest,
  type ListOralRegionalLinksRequest,
  type ListOralRevisionsRequest,
  type ListOralStructureChangesRequest,
  type ListOralWorkItemsRequest,
  getOralQuestion,
  getOralRevision,
  listOralCategories,
  listOralChambers,
  listOralQuestions,
  listOralRegionalLinks,
  listOralRevisions,
  listOralStructureChanges,
  listOralWorkItems,
} from '@inzpro/api-client/modules/oral-content'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { oralContentKeys } from './keys.js'

export const listOralQuestionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralQuestionsRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralQuestions(userId, req),
    listOralQuestions(req),
    httpClient,
  )

export const getOralQuestionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetOralQuestionRequest,
) =>
  effectQueryOptions(oralContentKeys.getOralQuestion(userId, req), getOralQuestion(req), httpClient)

export const listOralRevisionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralRevisionsRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralRevisions(userId, req),
    listOralRevisions(req),
    httpClient,
  )

export const getOralRevisionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetOralRevisionRequest,
) =>
  effectQueryOptions(oralContentKeys.getOralRevision(userId, req), getOralRevision(req), httpClient)

export const listOralStructureChangesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralStructureChangesRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralStructureChanges(userId, req),
    listOralStructureChanges(req),
    httpClient,
  )

export const listOralWorkItemsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralWorkItemsRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralWorkItems(userId, req),
    listOralWorkItems(req),
    httpClient,
  )

export const listOralRegionalLinksQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralRegionalLinksRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralRegionalLinks(userId, req),
    listOralRegionalLinks(req),
    httpClient,
  )

export const listOralCategoriesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralCategoriesRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralCategories(userId, req),
    listOralCategories(req),
    httpClient,
  )

export const listOralChambersQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListOralChambersRequest,
) =>
  effectQueryOptions(
    oralContentKeys.listOralChambers(userId, req),
    listOralChambers(req),
    httpClient,
  )
