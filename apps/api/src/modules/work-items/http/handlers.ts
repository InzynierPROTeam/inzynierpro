import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { limitByUser, accountReadLimit, accountWriteLimit } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { withOffsetPageContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import {
  failLearningContentRead,
  failSourceWrite,
  sourceConflict,
  eliBuildNotFound,
  referenceDocumentNotFound,
} from '~api/modules/learning-content/http/errors.js'
import { failNotificationsWrite } from '~api/modules/notifications/http/errors.js'
import {
  failStaffRead,
  staffPermissionRequired,
  failStaffWrite,
} from '~api/modules/staff/http/errors.js'
import { failSubmissionsWrite } from '~api/modules/submissions/http/errors.js'

import {
  getWorkEditionReview,
  listWorkEditionReviewChanges,
} from '../application/edition-review.query.js'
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
} from '../application/list-work.query.js'
import { publishEditionReview } from '../application/publish-edition-review.command.js'
import {
  confirmReferenceCheck,
  decideNoReferenceImpact,
} from '../application/reference-check.command.js'
import { getReferenceCheck } from '../application/reference-check.query.js'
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
} from '../application/work.command.js'
import { workConflict, failWork } from './errors.js'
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
} from './mappers.js'

export const layer = HttpApiBuilder.group(Api, 'WorkItems', handlers =>
  handlers
    .handle('ListWorkItems', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWork(user.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkItemDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('GetWorkCounts', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getWorkCounts(user.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkAssignees', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkAssignees(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkPaths', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkPaths(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkSources', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkSources(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkSourceDto)),
        Effect.catchTags({
          LearningContentReadError: failLearningContentRead,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkTargets', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkTargets(user.id, params.id, query)),
        Effect.flatMap(withOffsetPageContentAssetAddresses(previewContents, toWorkTargetDto)),
        Effect.catchTags({
          LearningContentReadError: failLearningContentRead,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkRedactions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkRedactions(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toWorkRedactionDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('ListWorkHistory', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => listWorkHistory(user.id, params.id, query)),
        Effect.map(page => mapOffsetPage(page, toHistoryEntryDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('SearchCatalogue', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => searchCatalogue(user.id, query)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          LearningContentReadError: failLearningContentRead,
        }),
      ),
    )
    .handle('GetReferenceCheck', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getReferenceCheck(user.id, params.id)),
        Effect.flatMap(withContentAssetAddresses(referenceCheckContents, toReferenceCheckDto)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          WorkError: failWork,
          SourceConflict: () => workConflict,
          InvalidWorkChange: () => workConflict,
          LearningContentReadError: failLearningContentRead,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          WorkError: failWork,
          LearningContentReadError: failLearningContentRead,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          WorkError: failWork,
          LearningContentReadError: failLearningContentRead,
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
          StaffReadError: failStaffRead,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          UnknownEliBuild: () => eliBuildNotFound,
          LearningContentReadError: failLearningContentRead,
          WorkError: failWork,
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
          StaffReadError: failStaffRead,
          InvalidWorkChange: () => workConflict,
          UnknownEliBuild: () => eliBuildNotFound,
          LearningContentReadError: failLearningContentRead,
          WorkError: failWork,
        }),
      ),
    )
    .handle('PublishReviewedEdition', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => publishEditionReview(user.id, params.id)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          InvalidWorkChange: () => workConflict,
          UnknownReferenceDocument: () => referenceDocumentNotFound,
          SourceConflict: () => sourceConflict,
          LearningContentReadError: failLearningContentRead,
          LearningContentWriteError: failSourceWrite,
          StaffWriteError: failStaffWrite,
          TransactionError: failTransaction,
          WorkError: failWork,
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
          StaffReadError: failStaffRead,

          InvalidWorkChange: () => workConflict,
          WorkError: failWork,
        }),
      ),
    )
    .handle('GetOriginal', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => getOriginal(user.id, params.id, params.redactionId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          InvalidWorkChange: () => workConflict,
          WorkError: failWork,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionNotFound: () => workConflict,
          NotificationsWriteError: failNotificationsWrite,
          SubmissionsWriteError: failSubmissionsWrite,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionNotFound: () => workConflict,
          NotificationsWriteError: failNotificationsWrite,
          SubmissionsWriteError: failSubmissionsWrite,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionNotFound: () => workConflict,
          NotificationsWriteError: failNotificationsWrite,
          SubmissionsWriteError: failSubmissionsWrite,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionNotFound: () => workConflict,
          NotificationsWriteError: failNotificationsWrite,
          SubmissionsWriteError: failSubmissionsWrite,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionsWriteError: failSubmissionsWrite,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          WorkError: failWork,
          TransactionError: failTransaction,
          SubmissionsWriteError: failSubmissionsWrite,
        }),
      ),
    ),
)
