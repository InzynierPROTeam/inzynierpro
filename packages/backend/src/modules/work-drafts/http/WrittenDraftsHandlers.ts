import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { discardWrittenDraft } from '~backend/modules/learning-content/application/DiscardWrittenDraftCommand.js'
import { saveWrittenDraft } from '~backend/modules/learning-content/application/SaveWrittenDraftCommand.js'
import { setWrittenQuestionPaths } from '~backend/modules/learning-content/application/SetWrittenQuestionPathsCommand.js'
import { verifyWrittenDraft } from '~backend/modules/learning-content/application/VerifyWrittenDraftCommand.js'
import { withdrawWrittenRevision } from '~backend/modules/learning-content/application/WithdrawWrittenRevisionCommand.js'
import {
  changeKindMismatch,
  questionImageUnknown,
  questionReferenceDocumentUnknown,
  questionReferenceUnavailable,
  questionReferenceUnlocated,
} from '~backend/modules/learning-content/http/QuestionDraftsErrors.js'
import {
  questionDocumentNotFound,
  questionPathUnavailable,
  writtenDraftConflict,
  writtenDraftNotVerified,
  writtenDraftVerificationMismatch,
  writtenQuestionNotFound,
  writtenRevisionNotWithdrawable,
} from '~backend/modules/learning-content/http/WrittenDraftsErrors.js'
import { toDraftContent } from '~backend/modules/learning-content/http/WrittenDraftsMappers.js'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { createWrittenQuestion } from '~backend/modules/work-drafts/application/CreateWrittenQuestionCommand.js'
import { openWrittenDraft } from '~backend/modules/work-drafts/application/OpenWrittenDraftCommand.js'
import { publishWrittenDraft } from '~backend/modules/work-drafts/application/PublishWrittenDraftCommand.js'
import { workConflict } from '~backend/modules/work-items/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenDrafts', handlers =>
  handlers
    .handle('CreateWrittenQuestion', ({ payload: { recall, ...payload } }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          createWrittenQuestion(
            user.id,
            { ...payload, ...toDraftContent(payload) },
            Option.fromUndefinedOr(recall),
          ),
        ),
        Effect.catchTags({
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownQuestionDocument: () => questionDocumentNotFound,
          UnavailableQuestionPath: () => questionPathUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
        }),
      ),
    )
    .handle('OpenWrittenDraft', ({ params, query }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          openWrittenDraft(user.id, params.questionId, Option.fromUndefinedOr(query.workItemId)),
        ),
        Effect.catchTags({
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
        }),
      ),
    )
    .handle('SaveWrittenDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          saveWrittenDraft(
            user.id,
            { ...params, version: payload.version },
            toDraftContent(payload),
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
        }),
      ),
    )
    .handle('VerifyWrittenDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          verifyWrittenDraft(
            user.id,
            { ...params, version: payload.version },
            payload.verification,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          DraftVerificationMismatch: () => writtenDraftVerificationMismatch,
          UnavailableQuestionReference: () => questionReferenceUnavailable,
          UnlocatedQuestionReference: () => questionReferenceUnlocated,
        }),
      ),
    )
    .handle('PublishWrittenDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          publishWrittenDraft(
            user.id,
            { ...params, version: payload.version },
            Option.fromNullOr(payload.changeKind),
          ),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          UnverifiedWrittenDraft: () => writtenDraftNotVerified,
          MismatchedChangeKind: () => changeKindMismatch,
        }),
      ),
    )
    .handle('WithdrawWrittenRevision', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => withdrawWrittenRevision(user.id, params, payload.reason)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          UnwithdrawableRevision: () => writtenRevisionNotWithdrawable,
        }),
      ),
    )
    .handle('DiscardWrittenDraft', ({ params, query }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => discardWrittenDraft(user.id, { ...params, version: query.version })),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
        }),
      ),
    )
    .handle('SetWrittenQuestionPaths', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          setWrittenQuestionPaths(user.id, params.questionId, payload.pathIds),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          UnavailableQuestionPath: () => questionPathUnavailable,
        }),
      ),
    ),
)
