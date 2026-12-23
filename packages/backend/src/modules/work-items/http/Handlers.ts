import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import {
  sourceConflict,
  eliBuildNotFound,
  referenceDocumentNotFound,
} from '~backend/modules/learning-content/http/Errors.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import { withOffsetPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import {
  getWorkEditionReview,
  listWorkEditionReviewChanges,
} from '../application/EditionReviewQuery.js'
import {
  listWork,
  getWorkCounts,
  listWorkAssignees,
  listWorkPaths,
  listWorkSources,
  listWorkTargets,
  listWorkRedactions,
  listWorkHistory,
  getWorkItem,
  searchCatalogue,
  getOriginal,
} from '../application/ListWorkQuery.js'
import { publishEditionReview } from '../application/PublishEditionReviewCommand.js'
import {
  confirmReferenceCheck,
  decideNoReferenceImpact,
} from '../application/ReferenceCheckCommand.js'
import { getReferenceCheck } from '../application/ReferenceCheckQuery.js'
import {
  assignWork,
  prioritizeWork,
  noteWork,
  changeWorkStatus,
  createTask,
  moveSource,
  mergeWork,
  detachSource,
  assessRecall,
  redactField,
  restoreField,
} from '../application/WorkCommand.js'
import { workConflict } from './Errors.js'
import {
  toTransition,
  referenceCheckContents,
  toReferenceCheckDto,
  toFragmentVersionPair,
  editionReviewContents,
  toEditionReviewChangeDto,
  toEditionReviewDto,
  toEvaluation,
  previewContents,
  toWorkTargetDto,
  toWorkRedactionDto,
  toWorkSourceDto,
  toHistoryEntryDto,
  toWorkItemDto,
} from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WorkItems', handlers =>
  handlers
    .handle('ListWorkItems', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWork(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetWorkCounts', () =>
      CurrentUser.pipe(
        Effect.flatMap(user => getWorkCounts(user.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkAssignees', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkAssignees(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkPaths', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkPaths(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkSources', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkSources(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkSourceDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkTargets', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkTargets(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkTargetDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkRedactions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkRedactions(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkRedactionDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkHistory', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkHistory(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toHistoryEntryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('SearchCatalogue', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => searchCatalogue(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetReferenceCheck', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getReferenceCheck(user.id, params.id)),
        Effect.flatMap(withContentAssetAddresses(referenceCheckContents, toReferenceCheckDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => workConflict,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('DecideNoReferenceImpact', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          decideNoReferenceImpact(
            user.id,
            params.id,
            toFragmentVersionPair(payload.fragment),
            payload.reasoning,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => workConflict,
          UnknownReferenceDocument: () => workConflict,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('ConfirmReferenceCheck', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => confirmReferenceCheck(user.id, params.id, payload.reasoning)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          SourceConflict: () => workConflict,
          UnknownReferenceDocument: () => workConflict,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('GetEditionReview', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getWorkEditionReview(user.id, params.id)),
        Effect.map(toEditionReviewDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('ListEditionReviewChanges', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => listWorkEditionReviewChanges(user.id, params.id, query)),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(editionReviewContents, toEditionReviewChangeDto),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('PublishReviewedEdition', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => publishEditionReview(user.id, params.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('GetWorkItem', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getWorkItem(user.id, params.id)),
        Effect.map(toWorkItemDto),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('GetOriginal', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => getOriginal(user.id, params.id, params.redactionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('AssignWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          assignWork(user.id, params.id, Option.fromNullOr(payload.assigneeId)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('PrioritizeWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => prioritizeWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('NoteWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => noteWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('ChangeWorkStatus', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => changeWorkStatus(user.id, params.id, toTransition(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('CreateTask', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => createTask(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('MoveSource', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => moveSource(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('MergeWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => mergeWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('DetachSource', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => detachSource(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('AssessRecall', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => assessRecall(user.id, params.id, toEvaluation(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('RedactField', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => redactField(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('RestoreField', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => restoreField(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          InvalidWorkChange: () => workConflict,
        }),
      ),
    ),
)
