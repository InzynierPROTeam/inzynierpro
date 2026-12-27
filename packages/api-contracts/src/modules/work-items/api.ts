import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import {
  EliBuildNotFound,
  SourceConflict,
  ReferenceDocumentNotFound,
} from '../learning-content/errors.js'
import { SavedEdition } from '../learning-content/responses.js'
import { StaffPermissionRequired } from '../staff/errors.js'
import { SyllabusNotFound, SyllabusRefused } from '../syllabi/errors.js'
import { WorkConflict } from './errors.js'
import {
  WorkAssigneesQuery,
  WorkPathsQuery,
  WorkTargetsQuery,
  WorkParams,
  NoReferenceImpactPayload,
  ConfirmReferenceCheckPayload,
  WorkQuery,
  AssignWorkPayload,
  PrioritizeWorkPayload,
  NoteWorkPayload,
  ChangeWorkStatusPayload,
  CatalogueQuery,
  CreateTaskPayload,
  MoveSourcePayload,
  MergeWorkPayload,
  DetachSourcePayload,
  AssessRecallPayload,
  RedactFieldPayload,
  RestoreFieldPayload,
  OriginalParams,
} from './requests.js'
import {
  WorkPage,
  ReferenceCheckDetails,
  EditionReview,
  SyllabusReview,
  EditionReviewChanges,
  WorkItem,
  WorkCounts,
  WorkAssigneesResponse,
  WorkPathsResponse,
  WorkSourcesResponse,
  WorkTargetsResponse,
  WorkRedactionsResponse,
  WorkHistoryResponse,
  Catalogue,
  Original,
  ChamberDataCheck,
} from './responses.js'

export const GetChamberDataCheckEndpoint = HttpApiEndpoint.get(
  'GetChamberDataCheck',
  '/admin/work-items/:id/chamber-data-check',
  {
    params: WorkParams,
    success: ChamberDataCheck,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountReadLimit)

export const ListWorkItemsEndpoint = HttpApiEndpoint.get('ListWorkItems', '/admin/work-items', {
  query: WorkQuery,
  success: WorkPage,
  error: [InvalidRequest, StaffPermissionRequired],
}).middleware(AccountReadLimit)

export const AssignWorkEndpoint = HttpApiEndpoint.post(
  'AssignWork',
  '/admin/work-items/:id/assign',
  {
    params: WorkParams,
    payload: AssignWorkPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const PrioritizeWorkEndpoint = HttpApiEndpoint.post(
  'PrioritizeWork',
  '/admin/work-items/:id/priority',
  {
    params: WorkParams,
    payload: PrioritizeWorkPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const NoteWorkEndpoint = HttpApiEndpoint.post('NoteWork', '/admin/work-items/:id/notes', {
  params: WorkParams,
  payload: NoteWorkPayload,
  success: WorkParams,
  error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
}).middleware(AccountWriteLimit)

export const ChangeWorkStatusEndpoint = HttpApiEndpoint.post(
  'ChangeWorkStatus',
  '/admin/work-items/:id/status',
  {
    params: WorkParams,
    payload: ChangeWorkStatusPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const GetEditionReviewEndpoint = HttpApiEndpoint.get(
  'GetEditionReview',
  '/admin/work-items/:id/edition-review',
  {
    params: WorkParams,
    success: EditionReview,
    error: [
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      ReferenceDocumentNotFound,
      EliBuildNotFound,
    ],
  },
).middleware(AccountReadLimit)

export const ListEditionReviewChangesEndpoint = HttpApiEndpoint.get(
  'ListEditionReviewChanges',
  '/admin/work-items/:id/edition-review/changes',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: EditionReviewChanges,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict, EliBuildNotFound],
  },
).middleware(AccountReadLimit)

export const PublishReviewedEditionEndpoint = HttpApiEndpoint.post(
  'PublishReviewedEdition',
  '/admin/work-items/:id/edition-review/publish',
  {
    params: WorkParams,
    success: SavedEdition,
    error: [
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      SourceConflict,
      ReferenceDocumentNotFound,
    ],
  },
).middleware(AccountWriteLimit)

export const GetSyllabusReviewEndpoint = HttpApiEndpoint.get(
  'GetSyllabusReview',
  '/admin/work-items/:id/syllabus-review',
  {
    params: WorkParams,
    success: SyllabusReview,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict, SyllabusNotFound],
  },
).middleware(AccountReadLimit)

export const ConfirmSyllabusReviewEndpoint = HttpApiEndpoint.post(
  'ConfirmSyllabusReview',
  '/admin/work-items/:id/syllabus-review/confirm',
  {
    params: WorkParams,
    success: WorkParams,
    error: [
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      SyllabusNotFound,
      SyllabusRefused,
      SourceConflict,
    ],
  },
).middleware(AccountWriteLimit)

export const GetWorkItemEndpoint = HttpApiEndpoint.get('GetWorkItem', '/admin/work-items/:id', {
  params: WorkParams,
  success: WorkItem,
  error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
}).middleware(AccountReadLimit)

export const GetWorkCountsEndpoint = HttpApiEndpoint.get('GetWorkCounts', '/admin/work-counts', {
  success: WorkCounts,
  error: [InvalidRequest, StaffPermissionRequired],
}).middleware(AccountReadLimit)

export const ListWorkAssigneesEndpoint = HttpApiEndpoint.get(
  'ListWorkAssignees',
  '/admin/work-assignees',
  {
    query: WorkAssigneesQuery,
    success: WorkAssigneesResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const ListWorkPathsEndpoint = HttpApiEndpoint.get('ListWorkPaths', '/admin/work-paths', {
  query: WorkPathsQuery,
  success: WorkPathsResponse,
  error: [InvalidRequest, StaffPermissionRequired],
}).middleware(AccountReadLimit)

export const ListWorkSourcesEndpoint = HttpApiEndpoint.get(
  'ListWorkSources',
  '/admin/work-items/:id/sources',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkSourcesResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const ListWorkTargetsEndpoint = HttpApiEndpoint.get(
  'ListWorkTargets',
  '/admin/work-items/:id/targets',
  {
    params: WorkParams,
    query: WorkTargetsQuery,
    success: WorkTargetsResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const ListWorkRedactionsEndpoint = HttpApiEndpoint.get(
  'ListWorkRedactions',
  '/admin/work-items/:id/redactions',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkRedactionsResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const ListWorkHistoryEndpoint = HttpApiEndpoint.get(
  'ListWorkHistory',
  '/admin/work-items/:id/history',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkHistoryResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const SearchCatalogueEndpoint = HttpApiEndpoint.get(
  'SearchCatalogue',
  '/admin/work-catalogue',
  {
    query: CatalogueQuery,
    success: Catalogue,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const CreateTaskEndpoint = HttpApiEndpoint.post('CreateTask', '/admin/work-items', {
  payload: CreateTaskPayload,
  success: WorkParams,
  error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
}).middleware(AccountWriteLimit)

export const MoveSourceEndpoint = HttpApiEndpoint.post('MoveSource', '/admin/work-items/:id/move', {
  params: WorkParams,
  payload: MoveSourcePayload,
  success: WorkParams,
  error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
}).middleware(AccountWriteLimit)

export const MergeWorkEndpoint = HttpApiEndpoint.post('MergeWork', '/admin/work-items/:id/merge', {
  params: WorkParams,
  payload: MergeWorkPayload,
  success: WorkParams,
  error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
}).middleware(AccountWriteLimit)

export const DetachSourceEndpoint = HttpApiEndpoint.post(
  'DetachSource',
  '/admin/work-items/:id/detach',
  {
    params: WorkParams,
    payload: DetachSourcePayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const AssessRecallEndpoint = HttpApiEndpoint.post(
  'AssessRecall',
  '/admin/work-items/:id/assess',
  {
    params: WorkParams,
    payload: AssessRecallPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const RedactFieldEndpoint = HttpApiEndpoint.post(
  'RedactField',
  '/admin/work-items/:id/redact',
  {
    params: WorkParams,
    payload: RedactFieldPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const RestoreFieldEndpoint = HttpApiEndpoint.post(
  'RestoreField',
  '/admin/work-items/:id/restore',
  {
    params: WorkParams,
    payload: RestoreFieldPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const GetOriginalEndpoint = HttpApiEndpoint.get(
  'GetOriginal',
  '/admin/work-items/:id/original/:redactionId',
  {
    params: OriginalParams,
    success: Original,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountReadLimit)

export const GetReferenceCheckEndpoint = HttpApiEndpoint.get(
  'GetReferenceCheck',
  '/admin/work-items/:id/reference-check',
  {
    params: WorkParams,
    success: ReferenceCheckDetails,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict, ReferenceDocumentNotFound],
  },
).middleware(AccountReadLimit)

export const DecideNoReferenceImpactEndpoint = HttpApiEndpoint.post(
  'DecideNoReferenceImpact',
  '/admin/work-items/:id/reference-check/no-impact',
  {
    params: WorkParams,
    payload: NoReferenceImpactPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const ConfirmReferenceCheckEndpoint = HttpApiEndpoint.post(
  'ConfirmReferenceCheck',
  '/admin/work-items/:id/reference-check/confirm',
  {
    params: WorkParams,
    payload: ConfirmReferenceCheckPayload,
    success: WorkParams,
    error: [InvalidRequest, StaffPermissionRequired, WorkConflict],
  },
).middleware(AccountWriteLimit)

export const WorkItemsApi = HttpApiGroup.make('WorkItems')
  .add(GetWorkItemEndpoint)
  .add(GetChamberDataCheckEndpoint)
  .add(SearchCatalogueEndpoint)
  .add(GetWorkCountsEndpoint)
  .add(ListWorkAssigneesEndpoint)
  .add(ListWorkPathsEndpoint)
  .add(ListWorkTargetsEndpoint)
  .add(ListWorkHistoryEndpoint)
  .add(ListWorkItemsEndpoint)
  .add(AssignWorkEndpoint)
  .add(PrioritizeWorkEndpoint)
  .add(NoteWorkEndpoint)
  .add(CreateTaskEndpoint)
  .middleware(Authentication)

export const WorkSubmissionsApi = HttpApiGroup.make('WorkSubmissions')
  .add(ListWorkSourcesEndpoint)
  .add(ListWorkRedactionsEndpoint)
  .add(GetOriginalEndpoint)
  .add(ChangeWorkStatusEndpoint)
  .add(MoveSourceEndpoint)
  .add(MergeWorkEndpoint)
  .add(DetachSourceEndpoint)
  .add(AssessRecallEndpoint)
  .add(RedactFieldEndpoint)
  .add(RestoreFieldEndpoint)
  .middleware(Authentication)

export const WorkReviewsApi = HttpApiGroup.make('WorkReviews')
  .add(GetReferenceCheckEndpoint)
  .add(DecideNoReferenceImpactEndpoint)
  .add(ConfirmReferenceCheckEndpoint)
  .add(GetEditionReviewEndpoint)
  .add(ListEditionReviewChangesEndpoint)
  .add(PublishReviewedEditionEndpoint)
  .add(GetSyllabusReviewEndpoint)
  .add(ConfirmSyllabusReviewEndpoint)
  .middleware(Authentication)
