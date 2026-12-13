import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'
import { createWrittenQuestion } from '~api/modules/learning-content/application/create-written-question.command.js'
import { discardWrittenDraft } from '~api/modules/learning-content/application/discard-written-draft.command.js'
import { openWrittenDraft } from '~api/modules/learning-content/application/open-written-draft.command.js'
import { publishWrittenDraft } from '~api/modules/learning-content/application/publish-written-draft.command.js'
import { saveWrittenDraft } from '~api/modules/learning-content/application/save-written-draft.command.js'
import { setWrittenQuestionPaths } from '~api/modules/learning-content/application/set-written-question-paths.command.js'
import { verifyWrittenDraft } from '~api/modules/learning-content/application/verify-written-draft.command.js'
import { withdrawWrittenRevision } from '~api/modules/learning-content/application/withdraw-written-revision.command.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { LearningContentRepositoryLive } from '~api/modules/learning-content/infrastructure/learning-content.repository.postgres.js'
import { ReferenceDocumentReaderLive } from '~api/modules/learning-content/infrastructure/reference-document.reader.postgres.js'
import { WrittenDraftRepositoryLive } from '~api/modules/learning-content/infrastructure/written-draft.repository.postgres.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import {
  changeKindMismatch,
  failQuestionDraftWrite,
  questionImageUnknown,
  questionReferenceDocumentUnknown,
  questionReferenceUnavailable,
  questionReferenceUnlocated,
} from './question-drafts.errors.js'
import {
  questionDocumentNotFound,
  questionPathUnavailable,
  writtenDraftConflict,
  writtenDraftNotVerified,
  writtenDraftVerificationMismatch,
  writtenQuestionNotFound,
  writtenRevisionNotWithdrawable,
} from './written-drafts.errors.js'
import { toDraftContent } from './written-drafts.mappers.js'

export const WrittenDraftsLive = HttpApiBuilder.group(Api, 'WrittenDrafts', handlers =>
  handlers
    .handle('CreateWrittenQuestion', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          createWrittenQuestion(user.id, { ...payload, ...toDraftContent(payload) }),
        ),
        Effect.catchTags({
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
    .handle('OpenWrittenDraft', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => openWrittenDraft(user.id, params.questionId)),
        Effect.catchTags({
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
        Effect.catchTags({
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

export const WrittenDraftsRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  LearningContentRepositoryLive,
  ReferenceDocumentReaderLive,
  WrittenDraftRepositoryLive,
  StaffReaderLive,
  StaffRepositoryLive,
  TransactionLive,
)
