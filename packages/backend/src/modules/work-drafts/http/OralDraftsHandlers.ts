import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { OralDraftContent } from '@inzpro/api-contracts/modules/oral-content/requests'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { addOralRegionalLink } from '~api/modules/learning-content/application/add-oral-regional-link.command.js'
import { discardOralDraft } from '~api/modules/learning-content/application/discard-oral-draft.command.js'
import { removeOralRegionalLink } from '~api/modules/learning-content/application/remove-oral-regional-link.command.js'
import { reorderOralQuestion } from '~api/modules/learning-content/application/reorder-oral-question.command.js'
import { saveOralDraft } from '~api/modules/learning-content/application/save-oral-draft.command.js'
import { setOralQuestionPaths } from '~api/modules/learning-content/application/set-oral-question-paths.command.js'
import { verifyOralDraft } from '~api/modules/learning-content/application/verify-oral-draft.command.js'
import { withdrawOralRevision } from '~api/modules/learning-content/application/withdraw-oral-revision.command.js'
import {
  oralCategoryNotFound,
  oralStructureInvalid,
  oralQuestionPathUnavailable,
  oralDraftConflict,
  oralDraftContentInvalid,
  oralDraftVerificationMismatch,
  oralDraftNotVerified,
  oralQuestionNotFound,
  oralRevisionNotWithdrawable,
} from '~api/modules/learning-content/http/oral-drafts.errors.js'
import {
  changeKindMismatch,
  failQuestionDraftWrite,
  questionImageUnknown,
  questionReferenceDocumentUnknown,
  questionReferenceUnavailable,
  questionReferenceUnlocated,
} from '~api/modules/learning-content/http/question-drafts.errors.js'
import { toDraftReferences } from '~api/modules/learning-content/http/question-drafts.mappers.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { createOralQuestionDraft } from '~api/modules/work-drafts/application/create-oral-question-draft.command.js'
import { openOralDraft } from '~api/modules/work-drafts/application/open-oral-draft.command.js'
import { publishOralDraft } from '~api/modules/work-drafts/application/publish-oral-draft.command.js'
import { failWork, workConflict } from '~api/modules/work-items/http/errors.js'

const toOralDraftContent = ({ body, answer, references }: OralDraftContent) => ({
  body,
  answer,
  references: toDraftReferences(references),
})

export const layer = HttpApiBuilder.group(Api, 'OralDrafts', handlers =>
  handlers
    .handle('CreateOralQuestion', ({ payload: { recall, ...payload } }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          createOralQuestionDraft(
            user.id,
            { ...payload, ...toOralDraftContent(payload) },
            Option.fromUndefinedOr(recall),
          ),
        ),
        Effect.catchTags({
          WorkError: failWork,
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralCategory: () => oralCategoryNotFound,
          UnavailableQuestionPath: () => oralQuestionPathUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
          LearningContentReadError: failQuestionDraftWrite,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('OpenOralDraft', ({ params, query }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          openOralDraft(user.id, params.questionId, Option.fromUndefinedOr(query.workItemId)),
        ),
        Effect.catchTags({
          InvalidWorkChange: () => workConflict,
          WorkError: failWork,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('SaveOralDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          saveOralDraft(
            user.id,
            { ...params, version: payload.version },
            toOralDraftContent(payload),
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
          LearningContentReadError: failQuestionDraftWrite,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('VerifyOralDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          verifyOralDraft(user.id, { ...params, version: payload.version }, payload.verification),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          DraftVerificationMismatch: () => oralDraftVerificationMismatch,
          UnavailableQuestionReference: () => questionReferenceUnavailable,
          UnlocatedQuestionReference: () => questionReferenceUnlocated,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('PublishOralDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          publishOralDraft(
            user.id,
            { ...params, version: payload.version },
            Option.fromNullOr(payload.changeKind),
          ),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          WorkError: failWork,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          UnverifiedOralDraft: () => oralDraftNotVerified,
          InvalidOralDraftContent: () => oralDraftContentInvalid,
          MismatchedChangeKind: () => changeKindMismatch,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('WithdrawOralRevision', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => withdrawOralRevision(user.id, params, payload.reason)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnwithdrawableRevision: () => oralRevisionNotWithdrawable,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('DiscardOralDraft', ({ params, query }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => discardOralDraft(user.id, { ...params, version: query.version })),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('SetOralQuestionPaths', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => setOralQuestionPaths(user.id, params.questionId, payload.pathIds)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnavailableQuestionPath: () => oralQuestionPathUnavailable,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('ReorderOralQuestion', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          reorderOralQuestion(user.id, params.questionId, payload.neighborId, payload.direction),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
          InvalidOralStructure: () => oralStructureInvalid,
        }),
      ),
    )
    .handle('AddOralRegionalLink', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          addOralRegionalLink(user.id, {
            questionId: params.questionId,
            districtChamberId: payload.districtChamberId,
            recalledSetId: Option.fromNullOr(payload.recalledSetId),
            sourceKind: Option.fromNullOr(payload.sourceKind),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
          InvalidOralStructure: () => oralStructureInvalid,
        }),
      ),
    )
    .handle('RemoveOralRegionalLink', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => removeOralRegionalLink(user.id, params.questionId, params.linkId)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownOralQuestion: () => oralQuestionNotFound,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    ),
)
