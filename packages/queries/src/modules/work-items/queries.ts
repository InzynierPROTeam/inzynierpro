import {
  listWorkItems,
  type ListWorkItemsRequest,
  getWorkCounts,
  type GetWorkCountsRequest,
  listWorkAssignees,
  type ListWorkAssigneesRequest,
  listWorkPaths,
  type ListWorkPathsRequest,
  listWorkSources,
  type ListWorkSourcesRequest,
  listWorkTargets,
  listWorkRedactions,
  listWorkHistory,
  type ListWorkTargetsRequest,
  type ListWorkRedactionsRequest,
  type ListWorkHistoryRequest,
  getReferenceCheck,
  type GetReferenceCheckRequest,
  getWorkItem,
  getChamberDataCheck,
  type GetChamberDataCheckRequest,
  getEditionReview,
  getSyllabusReview,
  type GetSyllabusReviewRequest,
  type GetEditionReviewRequest,
  listEditionReviewChanges,
  type ListEditionReviewChangesRequest,
  type GetWorkItemRequest,
  searchCatalogue,
  type SearchCatalogueRequest,
} from '@inzpro/api-client/modules/work-items'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { workKeys } from './keys.js'

export const listWorkItemsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkItemsRequest,
) => effectQueryOptions(workKeys.listWorkItems(user, req), listWorkItems(req), httpClient)

export const getWorkCountsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetWorkCountsRequest = {},
) => effectQueryOptions(workKeys.getWorkCounts(user, req), getWorkCounts(req), httpClient)

export const listWorkAssigneesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkAssigneesRequest = { query: {} },
) => effectQueryOptions(workKeys.listWorkAssignees(user, req), listWorkAssignees(req), httpClient)

export const listWorkPathsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkPathsRequest = { query: {} },
) => effectQueryOptions(workKeys.listWorkPaths(user, req), listWorkPaths(req), httpClient)

export const listWorkSourcesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkSourcesRequest,
) => effectQueryOptions(workKeys.listWorkSources(user, req), listWorkSources(req), httpClient)

export const listWorkTargetsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkTargetsRequest,
) => effectQueryOptions(workKeys.listWorkTargets(user, req), listWorkTargets(req), httpClient)

export const listWorkRedactionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkRedactionsRequest,
) => effectQueryOptions(workKeys.listWorkRedactions(user, req), listWorkRedactions(req), httpClient)

export const listWorkHistoryQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListWorkHistoryRequest,
) => effectQueryOptions(workKeys.listWorkHistory(user, req), listWorkHistory(req), httpClient)

export const listEditionReviewChangesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: ListEditionReviewChangesRequest,
) =>
  effectQueryOptions(
    workKeys.listEditionReviewChanges(user, req),
    listEditionReviewChanges(req),
    httpClient,
  )

export const getEditionReviewQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetEditionReviewRequest,
) => effectQueryOptions(workKeys.getEditionReview(user, req), getEditionReview(req), httpClient)

export const getWorkItemQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetWorkItemRequest,
) => effectQueryOptions(workKeys.getWorkItem(user, req), getWorkItem(req), httpClient)

export const getChamberDataCheckQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetChamberDataCheckRequest,
) =>
  effectQueryOptions(workKeys.getChamberDataCheck(user, req), getChamberDataCheck(req), httpClient)

export const searchCatalogueQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: SearchCatalogueRequest,
) => effectQueryOptions(workKeys.searchCatalogue(user, req), searchCatalogue(req), httpClient)

export const getReferenceCheckQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetReferenceCheckRequest,
) => effectQueryOptions(workKeys.getReferenceCheck(user, req), getReferenceCheck(req), httpClient)

export const getSyllabusReviewQueryOptions = (
  httpClient: HttpClient.HttpClient,
  user: UserId,
  req: GetSyllabusReviewRequest,
) => effectQueryOptions(workKeys.getSyllabusReview(user, req), getSyllabusReview(req), httpClient)
