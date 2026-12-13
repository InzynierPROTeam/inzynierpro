import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'
import { createWrittenQuestion } from '~api/modules/learning-content/application/create-written-question.command.js'
import { discardWrittenDraft } from '~api/modules/learning-content/application/discard-written-draft.command.js'
import { openWrittenDraft } from '~api/modules/learning-content/application/open-written-draft.command.js'
import { saveWrittenDraft } from '~api/modules/learning-content/application/save-written-draft.command.js'
import { setWrittenQuestionPaths } from '~api/modules/learning-content/application/set-written-question-paths.command.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { WrittenDraftRepositoryLive } from '~api/modules/learning-content/infrastructure/written-draft.repository.postgres.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import {
  failWrittenDraftWrite,
  questionDocumentNotFound,
  questionImageUnknown,
  questionPathUnavailable,
  writtenDraftConflict,
  writtenQuestionNotFound,
} from './written-drafts.errors.js'

export const WrittenDraftsLive = HttpApiBuilder.group(Api, 'WrittenDrafts', handlers =>
  handlers
    .handle('CreateWrittenQuestion', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => createWrittenQuestion(user.id, payload)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownQuestionDocument: () => questionDocumentNotFound,
          UnavailableQuestionPath: () => questionPathUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
          LearningContentReadError: failWrittenDraftWrite,
          LearningContentWriteError: failWrittenDraftWrite,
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
          LearningContentWriteError: failWrittenDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    )
    .handle('SaveWrittenDraft', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          saveWrittenDraft(user.id, { ...params, version: payload.version }, payload),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          StaffReadError: failStaffRead,
          StaffWriteError: failStaffWrite,
          UnknownWrittenQuestion: () => writtenQuestionNotFound,
          StaleWrittenDraft: () => writtenDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
          LearningContentReadError: failWrittenDraftWrite,
          LearningContentWriteError: failWrittenDraftWrite,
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
          LearningContentWriteError: failWrittenDraftWrite,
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
          LearningContentWriteError: failWrittenDraftWrite,
          TransactionError: failTransaction,
        }),
      ),
    ),
)

export const WrittenDraftsRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  WrittenDraftRepositoryLive,
  StaffReaderLive,
  StaffRepositoryLive,
  TransactionLive,
)
