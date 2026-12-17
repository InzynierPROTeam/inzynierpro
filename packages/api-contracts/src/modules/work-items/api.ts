import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import {
  EliBuildNotFound,
  SourceConflict,
  ReferenceDocumentNotFound,
} from '../learning-content/errors.js'
import { SavedEdition } from '../learning-content/responses.js'
import { StaffPermissionRequired } from '../staff/errors.js'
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
} from './responses.js'

export const ListWorkItemsEndpoint = HttpApiEndpoint.get('ListWorkItems', '/admin/work-items', {
  query: WorkQuery,
  success: WorkPage,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
})

export const AssignWorkEndpoint = HttpApiEndpoint.post(
  'AssignWork',
  '/admin/work-items/:id/assign',
  {
    params: WorkParams,
    payload: AssignWorkPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const PrioritizeWorkEndpoint = HttpApiEndpoint.post(
  'PrioritizeWork',
  '/admin/work-items/:id/priority',
  {
    params: WorkParams,
    payload: PrioritizeWorkPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const NoteWorkEndpoint = HttpApiEndpoint.post('NoteWork', '/admin/work-items/:id/notes', {
  params: WorkParams,
  payload: NoteWorkPayload,
  success: WorkParams,
  error: [
    InternalServerError,
    RateLimitExceeded,
    InvalidRequest,
    StaffPermissionRequired,
    WorkConflict,
  ],
})

export const ChangeWorkStatusEndpoint = HttpApiEndpoint.post(
  'ChangeWorkStatus',
  '/admin/work-items/:id/status',
  {
    params: WorkParams,
    payload: ChangeWorkStatusPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const GetEditionReviewEndpoint = HttpApiEndpoint.get(
  'GetEditionReview',
  '/admin/work-items/:id/edition-review',
  {
    params: WorkParams,
    success: EditionReview,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      ReferenceDocumentNotFound,
      EliBuildNotFound,
    ],
  },
)

export const ListEditionReviewChangesEndpoint = HttpApiEndpoint.get(
  'ListEditionReviewChanges',
  '/admin/work-items/:id/edition-review/changes',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: EditionReviewChanges,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      EliBuildNotFound,
    ],
  },
)

export const PublishReviewedEditionEndpoint = HttpApiEndpoint.post(
  'PublishReviewedEdition',
  '/admin/work-items/:id/edition-review/publish',
  {
    params: WorkParams,
    success: SavedEdition,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      SourceConflict,
      ReferenceDocumentNotFound,
    ],
  },
)

export const GetWorkItemEndpoint = HttpApiEndpoint.get('GetWorkItem', '/admin/work-items/:id', {
  params: WorkParams,
  success: WorkItem,
  error: [
    InternalServerError,
    RateLimitExceeded,
    InvalidRequest,
    StaffPermissionRequired,
    WorkConflict,
  ],
})

export const GetWorkCountsEndpoint = HttpApiEndpoint.get('GetWorkCounts', '/admin/work-counts', {
  success: WorkCounts,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
})

export const ListWorkAssigneesEndpoint = HttpApiEndpoint.get(
  'ListWorkAssignees',
  '/admin/work-assignees',
  {
    query: WorkAssigneesQuery,
    success: WorkAssigneesResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const ListWorkPathsEndpoint = HttpApiEndpoint.get('ListWorkPaths', '/admin/work-paths', {
  query: WorkPathsQuery,
  success: WorkPathsResponse,
  error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
})

export const ListWorkSourcesEndpoint = HttpApiEndpoint.get(
  'ListWorkSources',
  '/admin/work-items/:id/sources',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkSourcesResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const ListWorkTargetsEndpoint = HttpApiEndpoint.get(
  'ListWorkTargets',
  '/admin/work-items/:id/targets',
  {
    params: WorkParams,
    query: WorkTargetsQuery,
    success: WorkTargetsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const ListWorkRedactionsEndpoint = HttpApiEndpoint.get(
  'ListWorkRedactions',
  '/admin/work-items/:id/redactions',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkRedactionsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const ListWorkHistoryEndpoint = HttpApiEndpoint.get(
  'ListWorkHistory',
  '/admin/work-items/:id/history',
  {
    params: WorkParams,
    query: OffsetPagination,
    success: WorkHistoryResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const SearchCatalogueEndpoint = HttpApiEndpoint.get(
  'SearchCatalogue',
  '/admin/work-catalogue',
  {
    query: CatalogueQuery,
    success: Catalogue,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, StaffPermissionRequired],
  },
)

export const CreateTaskEndpoint = HttpApiEndpoint.post('CreateTask', '/admin/work-items', {
  payload: CreateTaskPayload,
  success: WorkParams,
  error: [
    InternalServerError,
    RateLimitExceeded,
    InvalidRequest,
    StaffPermissionRequired,
    WorkConflict,
  ],
})

export const MoveSourceEndpoint = HttpApiEndpoint.post('MoveSource', '/admin/work-items/:id/move', {
  params: WorkParams,
  payload: MoveSourcePayload,
  success: WorkParams,
  error: [
    InternalServerError,
    RateLimitExceeded,
    InvalidRequest,
    StaffPermissionRequired,
    WorkConflict,
  ],
})

export const MergeWorkEndpoint = HttpApiEndpoint.post('MergeWork', '/admin/work-items/:id/merge', {
  params: WorkParams,
  payload: MergeWorkPayload,
  success: WorkParams,
  error: [
    InternalServerError,
    RateLimitExceeded,
    InvalidRequest,
    StaffPermissionRequired,
    WorkConflict,
  ],
})

export const DetachSourceEndpoint = HttpApiEndpoint.post(
  'DetachSource',
  '/admin/work-items/:id/detach',
  {
    params: WorkParams,
    payload: DetachSourcePayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const AssessRecallEndpoint = HttpApiEndpoint.post(
  'AssessRecall',
  '/admin/work-items/:id/assess',
  {
    params: WorkParams,
    payload: AssessRecallPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const RedactFieldEndpoint = HttpApiEndpoint.post(
  'RedactField',
  '/admin/work-items/:id/redact',
  {
    params: WorkParams,
    payload: RedactFieldPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const RestoreFieldEndpoint = HttpApiEndpoint.post(
  'RestoreField',
  '/admin/work-items/:id/restore',
  {
    params: WorkParams,
    payload: RestoreFieldPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const GetOriginalEndpoint = HttpApiEndpoint.get(
  'GetOriginal',
  '/admin/work-items/:id/original/:redactionId',
  {
    params: OriginalParams,
    success: Original,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const GetReferenceCheckEndpoint = HttpApiEndpoint.get(
  'GetReferenceCheck',
  '/admin/work-items/:id/reference-check',
  {
    params: WorkParams,
    success: ReferenceCheckDetails,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
      ReferenceDocumentNotFound,
    ],
  },
)

export const DecideNoReferenceImpactEndpoint = HttpApiEndpoint.post(
  'DecideNoReferenceImpact',
  '/admin/work-items/:id/reference-check/no-impact',
  {
    params: WorkParams,
    payload: NoReferenceImpactPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const ConfirmReferenceCheckEndpoint = HttpApiEndpoint.post(
  'ConfirmReferenceCheck',
  '/admin/work-items/:id/reference-check/confirm',
  {
    params: WorkParams,
    payload: ConfirmReferenceCheckPayload,
    success: WorkParams,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      StaffPermissionRequired,
      WorkConflict,
    ],
  },
)

export const WorkItemsApi = HttpApiGroup.make('WorkItems')
  .add(GetWorkItemEndpoint)
  .add(GetReferenceCheckEndpoint)
  .add(DecideNoReferenceImpactEndpoint)
  .add(ConfirmReferenceCheckEndpoint)
  .add(GetEditionReviewEndpoint)
  .add(PublishReviewedEditionEndpoint)
  .add(ListEditionReviewChangesEndpoint)
  .add(SearchCatalogueEndpoint)
  .add(GetWorkCountsEndpoint)
  .add(ListWorkAssigneesEndpoint)
  .add(ListWorkPathsEndpoint)
  .add(ListWorkSourcesEndpoint)
  .add(ListWorkTargetsEndpoint)
  .add(ListWorkRedactionsEndpoint)
  .add(ListWorkHistoryEndpoint)
  .add(ListWorkItemsEndpoint)
  .add(AssignWorkEndpoint)
  .add(PrioritizeWorkEndpoint)
  .add(NoteWorkEndpoint)
  .add(ChangeWorkStatusEndpoint)
  .add(CreateTaskEndpoint)
  .add(MoveSourceEndpoint)
  .add(MergeWorkEndpoint)
  .add(DetachSourceEndpoint)
  .add(AssessRecallEndpoint)
  .add(RedactFieldEndpoint)
  .add(RestoreFieldEndpoint)
  .add(GetOriginalEndpoint)
  .middleware(Authentication)
