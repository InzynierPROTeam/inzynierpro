import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { OralDraftContent } from '@inzpro/api-contracts/modules/oral-content/requests'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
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
  questionImageUnknown,
  questionReferenceDocumentUnknown,
  questionReferenceUnavailable,
  questionReferenceUnlocated,
} from '~backend/modules/learning-content/http/QuestionDraftsErrors.js'
import { toDraftReferences } from '~backend/modules/learning-content/http/QuestionDraftsMappers.js'
import { createOralQuestionDraft } from '~backend/modules/work-drafts/application/CreateOralQuestionDraftCommand.js'
import { openOralDraft } from '~backend/modules/work-drafts/application/OpenOralDraftCommand.js'
import { publishOralDraft } from '~backend/modules/work-drafts/application/PublishOralDraftCommand.js'
import { workConflict } from '~backend/modules/work-items/http/Errors.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

const toOralDraftContent = ({ body, answer, references }: OralDraftContent) => ({
  body,
  answer,
  references: toDraftReferences(references),
})

export const layer = HttpApiBuilder.group(ServerApi, 'OralDrafts', handlers =>
  handlers
    .handle('CreateOralQuestion', ({ payload: { recall, ...payload } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          createOralQuestionDraft(
            user.id,
            { ...payload, ...toOralDraftContent(payload) },
            Option.fromUndefinedOr(recall),
          ),
        ),
        Effect.catchTags({
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralCategory: () => oralCategoryNotFound,
          UnavailableQuestionPath: () => oralQuestionPathUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
        }),
      ),
    )
    .handle('OpenOralDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          openOralDraft(user.id, params.questionId, Option.fromUndefinedOr(query.workItemId)),
        ),
        Effect.catchTags({
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
        }),
      ),
    )
    .handle('SaveOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          saveOralDraft(
            user.id,
            { ...params, version: payload.version },
            toOralDraftContent(payload),
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
        }),
      ),
    )
    .handle('VerifyOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          verifyOralDraft(user.id, { ...params, version: payload.version }, payload.verification),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          DraftVerificationMismatch: () => oralDraftVerificationMismatch,
          UnavailableQuestionReference: () => questionReferenceUnavailable,
          UnlocatedQuestionReference: () => questionReferenceUnlocated,
        }),
      ),
    )
    .handle('PublishOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          publishOralDraft(
            user.id,
            { ...params, version: payload.version },
            Option.fromNullOr(payload.changeKind),
          ),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
          UnverifiedOralDraft: () => oralDraftNotVerified,
          InvalidOralDraftContent: () => oralDraftContentInvalid,
          MismatchedChangeKind: () => changeKindMismatch,
        }),
      ),
    )
    .handle('WithdrawOralRevision', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => withdrawOralRevision(user.id, params, payload.reason)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnwithdrawableRevision: () => oralRevisionNotWithdrawable,
        }),
      ),
    )
    .handle('DiscardOralDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => discardOralDraft(user.id, { ...params, version: query.version })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          StaleOralDraft: () => oralDraftConflict,
        }),
      ),
    )
    .handle('SetOralQuestionPaths', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => setOralQuestionPaths(user.id, params.questionId, payload.pathIds)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnavailableQuestionPath: () => oralQuestionPathUnavailable,
        }),
      ),
    )
    .handle('ReorderOralQuestion', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          reorderOralQuestion(user.id, params.questionId, payload.neighborId, payload.direction),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          InvalidOralStructure: () => oralStructureInvalid,
        }),
      ),
    )
    .handle('AddOralRegionalLink', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          addOralRegionalLink(user.id, {
            questionId: params.questionId,
            districtChamberId: payload.districtChamberId,
            recalledSetId: Option.fromNullOr(payload.recalledSetId),
            sourceKind: Option.fromNullOr(payload.sourceKind),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
          InvalidOralStructure: () => oralStructureInvalid,
        }),
      ),
    )
    .handle('RemoveOralRegionalLink', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user => removeOralRegionalLink(user.id, params.questionId, params.linkId)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          UnknownOralQuestion: () => oralQuestionNotFound,
        }),
      ),
    ),
)
