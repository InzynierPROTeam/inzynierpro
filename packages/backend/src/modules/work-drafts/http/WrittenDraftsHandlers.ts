import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { discardWrittenDraft } from '~backend/modules/learning-content/application/DiscardWrittenDraftCommand.js'
import { saveWrittenDraft } from '~backend/modules/learning-content/application/SaveWrittenDraftCommand.js'
import { setWrittenQuestionPaths } from '~backend/modules/learning-content/application/SetWrittenQuestionPathsCommand.js'
import { verifyWrittenDraft } from '~backend/modules/learning-content/application/VerifyWrittenDraftCommand.js'
import { withdrawWrittenRevision } from '~backend/modules/learning-content/application/WithdrawWrittenRevisionCommand.js'
import {
  changeKindMismatch,
  failQuestionDraftWrite,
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
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~backend/modules/staff/http/Errors.js'
import { createWrittenQuestion } from '~backend/modules/work-drafts/application/CreateWrittenQuestionCommand.js'
import { openWrittenDraft } from '~backend/modules/work-drafts/application/OpenWrittenDraftCommand.js'
import { publishWrittenDraft } from '~backend/modules/work-drafts/application/PublishWrittenDraftCommand.js'
import { failWork, workConflict } from '~backend/modules/work-items/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

export const layer = HttpApiBuilder.group(Api, 'WrittenDrafts', handlers =>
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
          WorkError: failWork,
          InvalidWorkChange: () => workConflict,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownQuestionDocument: () => questionDocumentNotFound,
          UnavailableQuestionPath: () => questionPathUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
          LearningContentReadError: failQuestionDraftWrite,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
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
          WorkError: failWork,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
          UnknownReferenceDocument: () => questionReferenceDocumentUnknown,
          LearningContentReadError: failQuestionDraftWrite,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          DraftVerificationMismatch: () => writtenDraftVerificationMismatch,
          UnavailableQuestionReference: () => questionReferenceUnavailable,
          UnlocatedQuestionReference: () => questionReferenceUnlocated,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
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
          WorkError: failWork,
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          UnverifiedWrittenDraft: () => writtenDraftNotVerified,
          MismatchedChangeKind: () => changeKindMismatch,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('WithdrawWrittenRevision', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => withdrawWrittenRevision(user.id, params, payload.reason)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          UnwithdrawableRevision: () => writtenRevisionNotWithdrawable,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('DiscardWrittenDraft', ({ params, query }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => discardWrittenDraft(user.id, { ...params, version: query.version })),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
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
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          UnavailableQuestionPath: () => questionPathUnavailable,
          LearningContentWriteError: failQuestionDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    ),
)
