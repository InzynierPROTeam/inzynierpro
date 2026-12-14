import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { KnowledgeCheckContent } from '@inzpro/api-contracts/modules/knowledge-check-content/requests'
import {
  trueFalseCheckOptions,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { TransactionLive, failTransaction } from '~api/lib/transaction.js'
import {
  failStaffRead,
  failStaffWrite,
  staffPermissionRequired,
} from '~api/modules/staff/http/errors.js'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import { createKnowledgeCheckDraft } from '../application/create-knowledge-check-draft.command.js'
import { discardKnowledgeCheckDraft } from '../application/discard-knowledge-check-draft.command.js'
import { openKnowledgeCheckDraft } from '../application/open-knowledge-check-draft.command.js'
import { publishKnowledgeCheckDraft } from '../application/publish-knowledge-check-draft.command.js'
import { reapproveKnowledgeCheck } from '../application/reapprove-knowledge-check.command.js'
import { saveKnowledgeCheckDraft } from '../application/save-knowledge-check-draft.command.js'
import { withdrawKnowledgeCheckRevision } from '../application/withdraw-knowledge-check-revision.command.js'
import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check-draft.model.js'
import { ContentAssetReaderLive } from '../infrastructure/content-asset.reader.postgres.js'
import { KnowledgeCheckDraftRepositoryLive } from '../infrastructure/knowledge-check-draft.repository.postgres.js'
import { OralDraftRepositoryLive } from '../infrastructure/oral-draft.repository.postgres.js'
import {
  failKnowledgeCheckWrite,
  knowledgeCheckBasisUnavailable,
  knowledgeCheckContentInvalid,
  knowledgeCheckDraftConflict,
  knowledgeCheckNotFound,
  knowledgeCheckNotReapprovable,
  knowledgeCheckNotWithdrawable,
} from './knowledge-check-drafts.errors.js'
import { oralQuestionNotFound } from './oral-drafts.errors.js'
import { questionImageUnknown } from './question-drafts.errors.js'

const toDraftContent = (content: KnowledgeCheckContent): KnowledgeCheckDraftContent => ({
  format: content.format,
  prompt: content.prompt,
  explanation: content.explanation,
  options:
    content.format === trueFalseFormat
      ? trueFalseCheckOptions(content.correctAnswer)
      : content.options,
})

export const KnowledgeCheckDraftsLive = HttpApiBuilder.group(
  Api,
  'KnowledgeCheckDrafts',
  handlers =>
    handlers
      .handle('CreateKnowledgeCheck', ({ params, payload }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user =>
            createKnowledgeCheckDraft(user.id, params.questionId, toDraftContent(payload)),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnavailableKnowledgeCheckBasis: () => knowledgeCheckBasisUnavailable,
            UnknownContentAsset: () => questionImageUnknown,
            LearningContentReadError: failKnowledgeCheckWrite,
          }),
        ),
      )
      .handle('OpenKnowledgeCheckDraft', ({ params }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user => openKnowledgeCheckDraft(user.id, params)),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
          }),
        ),
      )
      .handle('SaveKnowledgeCheckDraft', ({ params, payload }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user =>
            saveKnowledgeCheckDraft(
              user.id,
              { ...params, version: payload.version },
              toDraftContent(payload),
            ),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
            StaleKnowledgeCheckDraft: () => knowledgeCheckDraftConflict,
            UnknownContentAsset: () => questionImageUnknown,
            LearningContentReadError: failKnowledgeCheckWrite,
          }),
        ),
      )
      .handle('PublishKnowledgeCheckDraft', ({ params, payload }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user =>
            publishKnowledgeCheckDraft(
              user.id,
              { ...params, version: payload.version },
              payload.oralRevisionId,
            ),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
            StaleKnowledgeCheckDraft: () => knowledgeCheckDraftConflict,
            UnavailableKnowledgeCheckBasis: () => knowledgeCheckBasisUnavailable,
            InvalidKnowledgeCheckContent: () => knowledgeCheckContentInvalid,
          }),
        ),
      )
      .handle('ReapproveKnowledgeCheck', ({ params, payload }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user => reapproveKnowledgeCheck(user.id, params, payload.oralRevisionId)),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
            UnavailableKnowledgeCheckBasis: () => knowledgeCheckBasisUnavailable,
            UnreapprovableKnowledgeCheck: () => knowledgeCheckNotReapprovable,
          }),
        ),
      )
      .handle('WithdrawKnowledgeCheckRevision', ({ params, payload }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user => withdrawKnowledgeCheckRevision(user.id, params, payload.reason)),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
            UnwithdrawableKnowledgeCheckRevision: () => knowledgeCheckNotWithdrawable,
          }),
        ),
      )
      .handle('DiscardKnowledgeCheckDraft', ({ params, query }) =>
        limitByUser(accountWriteLimit).pipe(
          Effect.andThen(CurrentUser),
          Effect.flatMap(user =>
            discardKnowledgeCheckDraft(user.id, { ...params, version: query.version }),
          ),
          Effect.catchTags({
            StaffPermissionMissing: () => staffPermissionRequired,
            StaffReadError: failStaffRead,
            StaffWriteError: failStaffWrite,
            UnknownOralQuestion: () => oralQuestionNotFound,
            LearningContentWriteError: failKnowledgeCheckWrite,
            TransactionError: failTransaction,
            UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
            StaleKnowledgeCheckDraft: () => knowledgeCheckDraftConflict,
          }),
        ),
      ),
)

export const KnowledgeCheckDraftsRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  KnowledgeCheckDraftRepositoryLive,
  OralDraftRepositoryLive,
  StaffReaderLive,
  StaffRepositoryLive,
  TransactionLive,
)
