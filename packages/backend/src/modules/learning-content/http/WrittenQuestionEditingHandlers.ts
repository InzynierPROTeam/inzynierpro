import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CompatibilityCheckRequired } from '@inzpro/api-contracts/modules/content-proposals/errors'
import {
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  WrittenDraftConflict,
  WrittenDraftNeedsReview,
  WrittenDraftVerificationMismatch,
  WrittenQuestionNotFound,
  WrittenRevisionNotWithdrawable,
} from '@inzpro/api-contracts/modules/written-content/errors'
import { Effect, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ReleaseWrittenDraftCommand from '../application/written/ReleaseWrittenDraftCommand.js'
import * as SaveWrittenDraftCommand from '../application/written/SaveWrittenDraftCommand.js'
import * as SetWrittenQuestionPathsCommand from '../application/written/SetWrittenQuestionPathsCommand.js'
import * as VerifyWrittenDraftCommand from '../application/written/VerifyWrittenDraftCommand.js'
import * as WithdrawWrittenRevisionCommand from '../application/written/WithdrawWrittenRevisionCommand.js'
import { WrittenClassification } from '../domain/QuestionDraft.js'
import * as LearningContentRequestMapper from './LearningContentRequestMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenQuestionEditing', handlers =>
  handlers
    .handle('SaveWrittenDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveWrittenDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            content: {
              ...payload,
              classification: payload.classification
                ? Schema.decodeSync(WrittenClassification)(payload.classification)
                : payload.classification,
              references: LearningContentRequestMapper.toDraftReferences(payload.references),
            },
          }),
        ),
        Effect.catchTags({
          UnavailableQuestionPath: () =>
            Effect.fail(
              new QuestionPathUnavailable({ message: 'Importance requires an assigned path.' }),
            ),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
          ReferencedDocumentNotFound: () => Effect.fail(new QuestionReferenceDocumentUnknown()),
        }),
      ),
    )
    .handle('ReleaseWrittenDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ReleaseWrittenDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            reason: payload.reason,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
        }),
      ),
    )
    .handle('VerifyWrittenDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          VerifyWrittenDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            verification: payload.verification,
          }),
        ),
        Effect.catchTags({
          CompatibilityCheckPending: () => Effect.fail(new CompatibilityCheckRequired()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
          DraftNeedsReview: () => Effect.fail(new WrittenDraftNeedsReview()),
          DraftVerificationMismatch: () => Effect.fail(new WrittenDraftVerificationMismatch()),
          UnavailableQuestionReference: () => Effect.fail(new QuestionReferenceUnavailable()),
          UnlocatedQuestionReference: () => Effect.fail(new QuestionReferenceUnlocated()),
        }),
      ),
    )
    .handle('WithdrawWrittenRevision', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          WithdrawWrittenRevisionCommand.execute({
            actorId: user.id,
            ...params,
            reason: payload.reason,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          UnwithdrawableRevision: () => Effect.fail(new WrittenRevisionNotWithdrawable()),
        }),
      ),
    )
    .handle('SetWrittenQuestionPaths', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetWrittenQuestionPathsCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            pathIds: payload.pathIds,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          UnavailableQuestionPath: () => Effect.fail(new QuestionPathUnavailable()),
        }),
      ),
    ),
)
