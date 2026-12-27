import type {
  ListWorkItemsRequest,
  GetWorkCountsRequest,
  ListWorkAssigneesRequest,
  ListWorkPathsRequest,
  ListWorkSourcesRequest,
  ListWorkTargetsRequest,
  ListWorkRedactionsRequest,
  ListWorkHistoryRequest,
  GetReferenceCheckRequest,
  GetWorkItemRequest,
  GetChamberDataCheckRequest,
  GetEditionReviewRequest,
  GetSyllabusReviewRequest,
  ListEditionReviewChangesRequest,
  SearchCatalogueRequest,
} from '@inzpro/api-client/modules/work-items'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const workKeys = {
  all: ['work-items'] as const,
  queue: (user: UserId) => [...workKeys.all, 'queue', user] as const,
  filters: (user: UserId) => [...workKeys.all, 'filters', user] as const,
  listWorkItems: (user: UserId, req: ListWorkItemsRequest) =>
    [...workKeys.queue(user), 'listWorkItems', req] as const,
  getWorkCounts: (user: UserId, req: GetWorkCountsRequest) =>
    [...workKeys.queue(user), 'getWorkCounts', req] as const,
  listWorkAssignees: (user: UserId, req: ListWorkAssigneesRequest) =>
    [...workKeys.filters(user), 'listWorkAssignees', req] as const,
  listWorkPaths: (user: UserId, req: ListWorkPathsRequest) =>
    [...workKeys.filters(user), 'listWorkPaths', req] as const,
  listWorkSources: (user: UserId, req: ListWorkSourcesRequest) =>
    [...workKeys.queue(user), 'listWorkSources', req] as const,
  listWorkTargets: (user: UserId, req: ListWorkTargetsRequest) =>
    [...workKeys.queue(user), 'listWorkTargets', req] as const,
  listWorkRedactions: (user: UserId, req: ListWorkRedactionsRequest) =>
    [...workKeys.queue(user), 'listWorkRedactions', req] as const,
  listWorkHistory: (user: UserId, req: ListWorkHistoryRequest) =>
    [...workKeys.queue(user), 'listWorkHistory', req] as const,
  listEditionReviewChanges: (user: UserId, req: ListEditionReviewChangesRequest) =>
    [...workKeys.queue(user), 'listEditionReviewChanges', req] as const,
  getEditionReview: (user: UserId, req: GetEditionReviewRequest) =>
    [...workKeys.queue(user), 'getEditionReview', req] as const,
  getSyllabusReview: (user: UserId, req: GetSyllabusReviewRequest) =>
    [...workKeys.queue(user), 'getSyllabusReview', req] as const,
  getReferenceCheck: (user: UserId, req: GetReferenceCheckRequest) =>
    [...workKeys.queue(user), 'getReferenceCheck', req] as const,
  getWorkItem: (user: UserId, req: GetWorkItemRequest) =>
    [...workKeys.queue(user), 'getWorkItem', req] as const,
  getChamberDataCheck: (user: UserId, req: GetChamberDataCheckRequest) =>
    [...workKeys.queue(user), 'getChamberDataCheck', req] as const,
  searchCatalogue: (user: UserId, req: SearchCatalogueRequest) =>
    [...workKeys.filters(user), 'searchCatalogue', req] as const,
}
