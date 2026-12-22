import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { OralDraftContent } from '@inzpro/api-contracts/modules/oral-content/requests'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { addOralRegionalLink } from '~backend/modules/learning-content/application/AddOralRegionalLinkCommand.js'
import { discardOralDraft } from '~backend/modules/learning-content/application/DiscardOralDraftCommand.js'
import { removeOralRegionalLink } from '~backend/modules/learning-content/application/RemoveOralRegionalLinkCommand.js'
import { reorderOralQuestion } from '~backend/modules/learning-content/application/ReorderOralQuestionCommand.js'
import { saveOralDraft } from '~backend/modules/learning-content/application/SaveOralDraftCommand.js'
import { setOralQuestionPaths } from '~backend/modules/learning-content/application/SetOralQuestionPathsCommand.js'
import { verifyOralDraft } from '~backend/modules/learning-content/application/VerifyOralDraftCommand.js'
import { withdrawOralRevision } from '~backend/modules/learning-content/application/WithdrawOralRevisionCommand.js'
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
} from '~backend/modules/learning-content/http/OralDraftsErrors.js'
import {
  changeKindMismatch,
  failQuestionDraftWrite,
  questionImageUnknown,
  questionReferenceDocumentUnknown,
  questionReferenceUnavailable,
  questionReferenceUnlocated,
} from '~backend/modules/learning-content/http/QuestionDraftsErrors.js'
import { toDraftReferences } from '~backend/modules/learning-content/http/QuestionDraftsMappers.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~backend/modules/staff/http/Errors.js'
import { createOralQuestionDraft } from '~backend/modules/work-drafts/application/CreateOralQuestionDraftCommand.js'
import { openOralDraft } from '~backend/modules/work-drafts/application/OpenOralDraftCommand.js'
import { publishOralDraft } from '~backend/modules/work-drafts/application/PublishOralDraftCommand.js'
import { failWork, workConflict } from '~backend/modules/work-items/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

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
