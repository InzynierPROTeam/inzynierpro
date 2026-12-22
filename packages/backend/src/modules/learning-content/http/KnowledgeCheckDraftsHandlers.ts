import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { KnowledgeCheckContent } from '@inzpro/api-contracts/modules/knowledge-check-content/requests'
import {
  trueFalseCheckOptions,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { staffPermissionRequired } from '~backend/modules/staff/http/Errors.js'
import { accountWriteLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { createKnowledgeCheckDraft } from '../application/CreateKnowledgeCheckDraftCommand.js'
import { discardKnowledgeCheckDraft } from '../application/DiscardKnowledgeCheckDraftCommand.js'
import { openKnowledgeCheckDraft } from '../application/OpenKnowledgeCheckDraftCommand.js'
import { publishKnowledgeCheckDraft } from '../application/PublishKnowledgeCheckDraftCommand.js'
import { reapproveKnowledgeCheck } from '../application/ReapproveKnowledgeCheckCommand.js'
import { saveKnowledgeCheckDraft } from '../application/SaveKnowledgeCheckDraftCommand.js'
import { withdrawKnowledgeCheckRevision } from '../application/WithdrawKnowledgeCheckRevisionCommand.js'
import type { KnowledgeCheckDraftContent } from '../domain/KnowledgeCheckDraftModel.js'
import {
  knowledgeCheckBasisUnavailable,
  knowledgeCheckContentInvalid,
  knowledgeCheckDraftConflict,
  knowledgeCheckNotFound,
  knowledgeCheckNotReapprovable,
  knowledgeCheckNotWithdrawable,
} from './KnowledgeCheckDraftsErrors.js'
import { oralQuestionNotFound } from './OralDraftsErrors.js'
import { questionImageUnknown } from './QuestionDraftsErrors.js'

const toDraftContent = (content: KnowledgeCheckContent): KnowledgeCheckDraftContent => ({
  format: content.format,
  prompt: content.prompt,
  explanation: content.explanation,
  options:
    content.format === trueFalseFormat
      ? trueFalseCheckOptions(content.correctAnswer)
      : content.options,
})

export const layer = HttpApiBuilder.group(ServerApi, 'KnowledgeCheckDrafts', handlers =>
  handlers
    .handle('CreateKnowledgeCheck', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user =>
          createKnowledgeCheckDraft(user.id, params.questionId, toDraftContent(payload)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnavailableKnowledgeCheckBasis: () => knowledgeCheckBasisUnavailable,
          UnknownContentAsset: () => questionImageUnknown,
        }),
      ),
    )
    .handle('OpenKnowledgeCheckDraft', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(CurrentUser),
        Effect.flatMap(user => openKnowledgeCheckDraft(user.id, params)),
        Effect.catchTags({
          StaffPermissionMissing: () => staffPermissionRequired,
          UnknownOralQuestion: () => oralQuestionNotFound,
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
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
          StaleKnowledgeCheckDraft: () => knowledgeCheckDraftConflict,
          UnknownContentAsset: () => questionImageUnknown,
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
          UnknownOralQuestion: () => oralQuestionNotFound,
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
          UnknownOralQuestion: () => oralQuestionNotFound,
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
          UnknownOralQuestion: () => oralQuestionNotFound,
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
          UnknownOralQuestion: () => oralQuestionNotFound,
          UnknownKnowledgeCheck: () => knowledgeCheckNotFound,
          StaleKnowledgeCheckDraft: () => knowledgeCheckDraftConflict,
        }),
      ),
    ),
)
