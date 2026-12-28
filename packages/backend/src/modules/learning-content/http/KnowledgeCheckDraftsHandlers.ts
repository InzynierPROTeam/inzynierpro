import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CompatibilityCheckRequired } from '@inzpro/api-contracts/modules/content-proposals/errors'
import {
  KnowledgeCheckBasisUnavailable,
  KnowledgeCheckContentInvalid,
  KnowledgeCheckDraftConflict,
  KnowledgeCheckNotFound,
  KnowledgeCheckNotReapprovable,
  KnowledgeCheckNotWithdrawable,
} from '@inzpro/api-contracts/modules/knowledge-check-content/errors'
import type { KnowledgeCheckContent } from '@inzpro/api-contracts/modules/knowledge-check-content/requests'
import { QuestionImageUnknown } from '@inzpro/api-contracts/modules/learning-content/errors'
import { OralQuestionNotFound } from '@inzpro/api-contracts/modules/oral-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  trueFalseCheckOptions,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreateKnowledgeCheckDraftCommand from '../application/knowledge-check/CreateKnowledgeCheckDraftCommand.js'
import * as DiscardKnowledgeCheckDraftCommand from '../application/knowledge-check/DiscardKnowledgeCheckDraftCommand.js'
import * as OpenKnowledgeCheckDraftCommand from '../application/knowledge-check/OpenKnowledgeCheckDraftCommand.js'
import * as PublishKnowledgeCheckDraftCommand from '../application/knowledge-check/PublishKnowledgeCheckDraftCommand.js'
import * as ReapproveKnowledgeCheckCommand from '../application/knowledge-check/ReapproveKnowledgeCheckCommand.js'
import * as SaveKnowledgeCheckDraftCommand from '../application/knowledge-check/SaveKnowledgeCheckDraftCommand.js'
import * as WithdrawKnowledgeCheckRevisionCommand from '../application/knowledge-check/WithdrawKnowledgeCheckRevisionCommand.js'
import type { KnowledgeCheckDraftContent } from '../domain/knowledge-check/KnowledgeCheck.js'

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
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateKnowledgeCheckDraftCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            content: toDraftContent(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          UnavailableKnowledgeCheckBasis: () => Effect.fail(new KnowledgeCheckBasisUnavailable()),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
        }),
      ),
    )
    .handle('OpenKnowledgeCheckDraft', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          OpenKnowledgeCheckDraftCommand.execute({
            actorId: user.id,
            target: params,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
        }),
      ),
    )
    .handle('SaveKnowledgeCheckDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveKnowledgeCheckDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            content: toDraftContent(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
          StaleDraft: () => Effect.fail(new KnowledgeCheckDraftConflict()),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
        }),
      ),
    )
    .handle('PublishKnowledgeCheckDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishKnowledgeCheckDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            oralRevisionId: payload.oralRevisionId,
          }),
        ),
        Effect.catchTags({
          CompatibilityCheckPending: () => Effect.fail(new CompatibilityCheckRequired()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
          StaleDraft: () => Effect.fail(new KnowledgeCheckDraftConflict()),
          UnavailableKnowledgeCheckBasis: () => Effect.fail(new KnowledgeCheckBasisUnavailable()),
          InvalidDraftContent: () => Effect.fail(new KnowledgeCheckContentInvalid()),
        }),
      ),
    )
    .handle('ReapproveKnowledgeCheck', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ReapproveKnowledgeCheckCommand.execute({
            actorId: user.id,
            target: params,
            oralRevisionId: payload.oralRevisionId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
          UnavailableKnowledgeCheckBasis: () => Effect.fail(new KnowledgeCheckBasisUnavailable()),
          UnreapprovableKnowledgeCheck: () => Effect.fail(new KnowledgeCheckNotReapprovable()),
        }),
      ),
    )
    .handle('WithdrawKnowledgeCheckRevision', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          WithdrawKnowledgeCheckRevisionCommand.execute({
            actorId: user.id,
            target: params,
            reason: payload.reason,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
          UnwithdrawableRevision: () => Effect.fail(new KnowledgeCheckNotWithdrawable()),
        }),
      ),
    )
    .handle('DiscardKnowledgeCheckDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DiscardKnowledgeCheckDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: query.version },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          KnowledgeCheckNotFound: () => Effect.fail(new KnowledgeCheckNotFound()),
          StaleDraft: () => Effect.fail(new KnowledgeCheckDraftConflict()),
        }),
      ),
    ),
)
