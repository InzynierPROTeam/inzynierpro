import type {
  GetReferenceCheckEndpoint,
  DecideNoReferenceImpactEndpoint,
  ConfirmReferenceCheckEndpoint,
  ListWorkItemsEndpoint,
  GetWorkCountsEndpoint,
  ListWorkAssigneesEndpoint,
  ListWorkPathsEndpoint,
  ListWorkSourcesEndpoint,
  ListWorkTargetsEndpoint,
  ListWorkRedactionsEndpoint,
  ListWorkHistoryEndpoint,
  GetWorkItemEndpoint,
  GetChamberDataCheckEndpoint,
  GetEditionReviewEndpoint,
  PublishReviewedEditionEndpoint,
  GetSyllabusReviewEndpoint,
  ConfirmSyllabusReviewEndpoint,
  ListEditionReviewChangesEndpoint,
  SearchCatalogueEndpoint,
  GetOriginalEndpoint,
  AssignWorkEndpoint,
  PrioritizeWorkEndpoint,
  NoteWorkEndpoint,
  ChangeWorkStatusEndpoint,
  CreateTaskEndpoint,
  MoveSourceEndpoint,
  MergeWorkEndpoint,
  DetachSourceEndpoint,
  AssessRecallEndpoint,
  RedactFieldEndpoint,
  RestoreFieldEndpoint,
} from '@inzpro/api-contracts/modules/work-items/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const listWorkItems = (req: ListWorkItemsRequest) =>
  apiAction(api => api.WorkItems.ListWorkItems(req))

export type ListWorkItemsRequest = InferEndpointRequest<typeof ListWorkItemsEndpoint>

export type ListWorkItemsRes = Effect.Success<ReturnType<typeof listWorkItems>>

export type ListWorkItemsError = Effect.Error<ReturnType<typeof listWorkItems>>

export const getWorkCounts = (req: GetWorkCountsRequest = {}) =>
  apiAction(api => api.WorkItems.GetWorkCounts(req))

export type GetWorkCountsRequest = InferEndpointRequest<typeof GetWorkCountsEndpoint>

export type GetWorkCountsRes = Effect.Success<ReturnType<typeof getWorkCounts>>

export type GetWorkCountsError = Effect.Error<ReturnType<typeof getWorkCounts>>

export const listWorkAssignees = (req: ListWorkAssigneesRequest = { query: {} }) =>
  apiAction(api => api.WorkItems.ListWorkAssignees(req))

export type ListWorkAssigneesRequest = InferEndpointRequest<typeof ListWorkAssigneesEndpoint>

export type ListWorkAssigneesRes = Effect.Success<ReturnType<typeof listWorkAssignees>>

export type ListWorkAssigneesError = Effect.Error<ReturnType<typeof listWorkAssignees>>

export const listWorkPaths = (req: ListWorkPathsRequest = { query: {} }) =>
  apiAction(api => api.WorkItems.ListWorkPaths(req))

export type ListWorkPathsRequest = InferEndpointRequest<typeof ListWorkPathsEndpoint>

export type ListWorkPathsRes = Effect.Success<ReturnType<typeof listWorkPaths>>

export type ListWorkPathsError = Effect.Error<ReturnType<typeof listWorkPaths>>

export const listWorkSources = (req: ListWorkSourcesRequest) =>
  apiAction(api => api.WorkSubmissions.ListWorkSources(req))

export type ListWorkSourcesRequest = InferEndpointRequest<typeof ListWorkSourcesEndpoint>

export type ListWorkSourcesRes = Effect.Success<ReturnType<typeof listWorkSources>>

export type ListWorkSourcesError = Effect.Error<ReturnType<typeof listWorkSources>>

export const listWorkTargets = (req: ListWorkTargetsRequest) =>
  apiAction(api => api.WorkItems.ListWorkTargets(req))

export type ListWorkTargetsRequest = InferEndpointRequest<typeof ListWorkTargetsEndpoint>

export type ListWorkTargetsRes = Effect.Success<ReturnType<typeof listWorkTargets>>

export type ListWorkTargetsError = Effect.Error<ReturnType<typeof listWorkTargets>>

export const listWorkRedactions = (req: ListWorkRedactionsRequest) =>
  apiAction(api => api.WorkSubmissions.ListWorkRedactions(req))

export type ListWorkRedactionsRequest = InferEndpointRequest<typeof ListWorkRedactionsEndpoint>

export type ListWorkRedactionsRes = Effect.Success<ReturnType<typeof listWorkRedactions>>

export type ListWorkRedactionsError = Effect.Error<ReturnType<typeof listWorkRedactions>>

export const listWorkHistory = (req: ListWorkHistoryRequest) =>
  apiAction(api => api.WorkItems.ListWorkHistory(req))

export type ListWorkHistoryRequest = InferEndpointRequest<typeof ListWorkHistoryEndpoint>

export type ListWorkHistoryRes = Effect.Success<ReturnType<typeof listWorkHistory>>

export type ListWorkHistoryError = Effect.Error<ReturnType<typeof listWorkHistory>>

export const publishReviewedEdition = (req: PublishReviewedEditionRequest) =>
  apiAction(api => api.WorkReviews.PublishReviewedEdition(req))

export type PublishReviewedEditionRequest = InferEndpointRequest<
  typeof PublishReviewedEditionEndpoint
>

export type PublishReviewedEditionRes = Effect.Success<ReturnType<typeof publishReviewedEdition>>

export type PublishReviewedEditionError = Effect.Error<ReturnType<typeof publishReviewedEdition>>

export const getEditionReview = (req: GetEditionReviewRequest) =>
  apiAction(api => api.WorkReviews.GetEditionReview(req))

export type GetEditionReviewRequest = InferEndpointRequest<typeof GetEditionReviewEndpoint>

export type GetEditionReviewRes = Effect.Success<ReturnType<typeof getEditionReview>>

export type GetEditionReviewError = Effect.Error<ReturnType<typeof getEditionReview>>

export const listEditionReviewChanges = (req: ListEditionReviewChangesRequest) =>
  apiAction(api => api.WorkReviews.ListEditionReviewChanges(req))

export type ListEditionReviewChangesRequest = InferEndpointRequest<
  typeof ListEditionReviewChangesEndpoint
>

export type ListEditionReviewChangesRes = Effect.Success<
  ReturnType<typeof listEditionReviewChanges>
>

export type ListEditionReviewChangesError = Effect.Error<
  ReturnType<typeof listEditionReviewChanges>
>

export const getWorkItem = (req: GetWorkItemRequest) =>
  apiAction(api => api.WorkItems.GetWorkItem(req))

export type GetWorkItemRequest = InferEndpointRequest<typeof GetWorkItemEndpoint>

export type GetWorkItemRes = Effect.Success<ReturnType<typeof getWorkItem>>

export type GetWorkItemError = Effect.Error<ReturnType<typeof getWorkItem>>

export const getChamberDataCheck = (req: GetChamberDataCheckRequest) =>
  apiAction(api => api.WorkItems.GetChamberDataCheck(req))

export type GetChamberDataCheckRequest = InferEndpointRequest<typeof GetChamberDataCheckEndpoint>

export type GetChamberDataCheckRes = Effect.Success<ReturnType<typeof getChamberDataCheck>>

export type GetChamberDataCheckError = Effect.Error<ReturnType<typeof getChamberDataCheck>>

export const searchCatalogue = (req: SearchCatalogueRequest) =>
  apiAction(api => api.WorkItems.SearchCatalogue(req))

export type SearchCatalogueRequest = InferEndpointRequest<typeof SearchCatalogueEndpoint>

export type SearchCatalogueRes = Effect.Success<ReturnType<typeof searchCatalogue>>

export type SearchCatalogueError = Effect.Error<ReturnType<typeof searchCatalogue>>

export const getOriginal = (req: GetOriginalRequest) =>
  apiAction(api => api.WorkSubmissions.GetOriginal(req))

export type GetOriginalRequest = InferEndpointRequest<typeof GetOriginalEndpoint>

export type GetOriginalRes = Effect.Success<ReturnType<typeof getOriginal>>

export type GetOriginalError = Effect.Error<ReturnType<typeof getOriginal>>

export const assignWork = (req: AssignWorkRequest) =>
  apiAction(api => api.WorkItems.AssignWork(req))

export type AssignWorkRequest = InferEndpointRequest<typeof AssignWorkEndpoint>

export type AssignWorkRes = Effect.Success<ReturnType<typeof assignWork>>

export type AssignWorkError = Effect.Error<ReturnType<typeof assignWork>>

export const prioritizeWork = (req: PrioritizeWorkRequest) =>
  apiAction(api => api.WorkItems.PrioritizeWork(req))

export type PrioritizeWorkRequest = InferEndpointRequest<typeof PrioritizeWorkEndpoint>

export type PrioritizeWorkRes = Effect.Success<ReturnType<typeof prioritizeWork>>

export type PrioritizeWorkError = Effect.Error<ReturnType<typeof prioritizeWork>>

export const noteWork = (req: NoteWorkRequest) => apiAction(api => api.WorkItems.NoteWork(req))

export type NoteWorkRequest = InferEndpointRequest<typeof NoteWorkEndpoint>

export type NoteWorkRes = Effect.Success<ReturnType<typeof noteWork>>

export type NoteWorkError = Effect.Error<ReturnType<typeof noteWork>>

export const changeWorkStatus = (req: ChangeWorkStatusRequest) =>
  apiAction(api => api.WorkSubmissions.ChangeWorkStatus(req))

export type ChangeWorkStatusRequest = InferEndpointRequest<typeof ChangeWorkStatusEndpoint>

export type ChangeWorkStatusRes = Effect.Success<ReturnType<typeof changeWorkStatus>>

export type ChangeWorkStatusError = Effect.Error<ReturnType<typeof changeWorkStatus>>

export const createTask = (req: CreateTaskRequest) =>
  apiAction(api => api.WorkItems.CreateTask(req))

export type CreateTaskRequest = InferEndpointRequest<typeof CreateTaskEndpoint>

export type CreateTaskRes = Effect.Success<ReturnType<typeof createTask>>

export type CreateTaskError = Effect.Error<ReturnType<typeof createTask>>

export const moveSource = (req: MoveSourceRequest) =>
  apiAction(api => api.WorkSubmissions.MoveSource(req))

export type MoveSourceRequest = InferEndpointRequest<typeof MoveSourceEndpoint>

export type MoveSourceRes = Effect.Success<ReturnType<typeof moveSource>>

export type MoveSourceError = Effect.Error<ReturnType<typeof moveSource>>

export const mergeWork = (req: MergeWorkRequest) =>
  apiAction(api => api.WorkSubmissions.MergeWork(req))

export type MergeWorkRequest = InferEndpointRequest<typeof MergeWorkEndpoint>

export type MergeWorkRes = Effect.Success<ReturnType<typeof mergeWork>>

export type MergeWorkError = Effect.Error<ReturnType<typeof mergeWork>>

export const detachSource = (req: DetachSourceRequest) =>
  apiAction(api => api.WorkSubmissions.DetachSource(req))

export type DetachSourceRequest = InferEndpointRequest<typeof DetachSourceEndpoint>

export type DetachSourceRes = Effect.Success<ReturnType<typeof detachSource>>

export type DetachSourceError = Effect.Error<ReturnType<typeof detachSource>>

export const assessRecall = (req: AssessRecallRequest) =>
  apiAction(api => api.WorkSubmissions.AssessRecall(req))

export type AssessRecallRequest = InferEndpointRequest<typeof AssessRecallEndpoint>

export type AssessRecallRes = Effect.Success<ReturnType<typeof assessRecall>>

export type AssessRecallError = Effect.Error<ReturnType<typeof assessRecall>>

export const redactField = (req: RedactFieldRequest) =>
  apiAction(api => api.WorkSubmissions.RedactField(req))

export type RedactFieldRequest = InferEndpointRequest<typeof RedactFieldEndpoint>

export type RedactFieldRes = Effect.Success<ReturnType<typeof redactField>>

export type RedactFieldError = Effect.Error<ReturnType<typeof redactField>>

export const restoreField = (req: RestoreFieldRequest) =>
  apiAction(api => api.WorkSubmissions.RestoreField(req))

export type RestoreFieldRequest = InferEndpointRequest<typeof RestoreFieldEndpoint>

export type RestoreFieldRes = Effect.Success<ReturnType<typeof restoreField>>

export type RestoreFieldError = Effect.Error<ReturnType<typeof restoreField>>

export const getReferenceCheck = (req: GetReferenceCheckRequest) =>
  apiAction(api => api.WorkReviews.GetReferenceCheck(req))

export type GetReferenceCheckRequest = InferEndpointRequest<typeof GetReferenceCheckEndpoint>

export type GetReferenceCheckRes = Effect.Success<ReturnType<typeof getReferenceCheck>>

export type GetReferenceCheckError = Effect.Error<ReturnType<typeof getReferenceCheck>>

export const decideNoReferenceImpact = (req: DecideNoReferenceImpactRequest) =>
  apiAction(api => api.WorkReviews.DecideNoReferenceImpact(req))

export type DecideNoReferenceImpactRequest = InferEndpointRequest<
  typeof DecideNoReferenceImpactEndpoint
>

export type DecideNoReferenceImpactRes = Effect.Success<ReturnType<typeof decideNoReferenceImpact>>

export type DecideNoReferenceImpactError = Effect.Error<ReturnType<typeof decideNoReferenceImpact>>

export const confirmReferenceCheck = (req: ConfirmReferenceCheckRequest) =>
  apiAction(api => api.WorkReviews.ConfirmReferenceCheck(req))

export type ConfirmReferenceCheckRequest = InferEndpointRequest<
  typeof ConfirmReferenceCheckEndpoint
>

export type ConfirmReferenceCheckRes = Effect.Success<ReturnType<typeof confirmReferenceCheck>>

export type ConfirmReferenceCheckError = Effect.Error<ReturnType<typeof confirmReferenceCheck>>

export const getSyllabusReview = (req: GetSyllabusReviewRequest) =>
  apiAction(api => api.WorkReviews.GetSyllabusReview(req))

export type GetSyllabusReviewRequest = InferEndpointRequest<typeof GetSyllabusReviewEndpoint>

export type GetSyllabusReviewRes = Effect.Success<ReturnType<typeof getSyllabusReview>>

export type GetSyllabusReviewError = Effect.Error<ReturnType<typeof getSyllabusReview>>

export const confirmSyllabusReview = (req: ConfirmSyllabusReviewRequest) =>
  apiAction(api => api.WorkReviews.ConfirmSyllabusReview(req))

export type ConfirmSyllabusReviewRequest = InferEndpointRequest<
  typeof ConfirmSyllabusReviewEndpoint
>

export type ConfirmSyllabusReviewRes = Effect.Success<ReturnType<typeof confirmSyllabusReview>>

export type ConfirmSyllabusReviewError = Effect.Error<ReturnType<typeof confirmSyllabusReview>>
