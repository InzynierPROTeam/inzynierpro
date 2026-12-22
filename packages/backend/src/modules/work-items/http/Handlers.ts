import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { withOffsetPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  sourceConflict,
  eliBuildNotFound,
  referenceDocumentNotFound,
} from '~backend/modules/learning-content/http/Errors.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import {
  limitByUser,
  accountReadLimit,
  accountWriteLimit,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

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
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWork(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('GetWorkCounts', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWorkCounts(user.id)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkAssignees', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkAssignees(user.id, query)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkPaths', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkPaths(user.id, query)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkSources', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkSources(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkSourceDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkTargets', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkTargets(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkTargetDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkRedactions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkRedactions(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkRedactionDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('ListWorkHistory', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkHistory(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toHistoryEntryDto)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('SearchCatalogue', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => searchCatalogue(user.id, query)),
        Effect.catchTags({ StaffPermissionMissing: () => staffPermissionRequired }),
      ),
    )
    .handle('GetReferenceCheck', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getReferenceCheck(user.id, params.id)),
        Effect.flatMap(withContentAssetAddresses(referenceCheckContents, toReferenceCheckDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          SourceConflict: () => workConflict,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
        }),
      ),
    )
    .handle('DecideNoReferenceImpact', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          decideNoReferenceImpact(
            user.id,
            params.id,
            toFragmentVersionPair(payload.fragment),
            payload.reasoning,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          SourceConflict: () => workConflict,
          UnknownReferenceDocument: () => workConflict,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('ConfirmReferenceCheck', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => confirmReferenceCheck(user.id, params.id, payload.reasoning)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          SourceConflict: () => workConflict,
          UnknownReferenceDocument: () => workConflict,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('GetEditionReview', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWorkEditionReview(user.id, params.id)),
        Effect.map(toEditionReviewDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('ListEditionReviewChanges', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkEditionReviewChanges(user.id, params.id, query)),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(editionReviewContents, toEditionReviewChangeDto),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          UnknownEliBuild: () => eliBuildNotFound,
        }),
      ),
    )
    .handle('PublishReviewedEdition', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => publishEditionReview(user.id, params.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
        }),
      ),
    )
    .handle('GetWorkItem', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWorkItem(user.id, params.id)),
        Effect.map(toWorkItemDto),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('GetOriginal', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getOriginal(user.id, params.id, params.redactionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('AssignWork', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          assignWork(user.id, params.id, Option.fromNullOr(payload.assigneeId)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('PrioritizeWork', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => prioritizeWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('NoteWork', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => noteWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('ChangeWorkStatus', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => changeWorkStatus(user.id, params.id, toTransition(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('CreateTask', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => createTask(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('MoveSource', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => moveSource(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('MergeWork', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => mergeWork(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('DetachSource', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => detachSource(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
          SubmissionNotFound: () => workConflict,
        }),
      ),
    )
    .handle('AssessRecall', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => assessRecall(user.id, params.id, toEvaluation(payload))),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('RedactField', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => redactField(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    )
    .handle('RestoreField', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => restoreField(user.id, params.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          InvalidWorkChange: () => workConflict,
        }),
      ),
    ),
)
