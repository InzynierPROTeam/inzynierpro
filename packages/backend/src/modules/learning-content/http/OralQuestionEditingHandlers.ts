import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CompatibilityCheckRequired } from '@inzpro/api-contracts/modules/content-proposals/errors'
import {
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
  QuestionReferenceUnavailable,
  QuestionReferenceUnlocated,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  OralDraftConflict,
  OralDraftNeedsReview,
  OralDraftVerificationMismatch,
  OralQuestionNotFound,
  OralRevisionNotWithdrawable,
  OralStructureInvalid,
} from '@inzpro/api-contracts/modules/oral-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as AddOralRegionalLinkCommand from '../application/oral/AddOralRegionalLinkCommand.js'
import * as ReleaseOralDraftCommand from '../application/oral/ReleaseOralDraftCommand.js'
import * as RemoveOralRegionalLinkCommand from '../application/oral/RemoveOralRegionalLinkCommand.js'
import * as ReorderOralQuestionCommand from '../application/oral/ReorderOralQuestionCommand.js'
import * as SaveOralDraftCommand from '../application/oral/SaveOralDraftCommand.js'
import * as SetOralQuestionPathsCommand from '../application/oral/SetOralQuestionPathsCommand.js'
import * as VerifyOralDraftCommand from '../application/oral/VerifyOralDraftCommand.js'
import * as WithdrawOralRevisionCommand from '../application/oral/WithdrawOralRevisionCommand.js'
import { OralClassification } from '../domain/QuestionDraft.js'
import * as LearningContentRequestMapper from './LearningContentRequestMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralQuestionEditing', handlers =>
  handlers
    .handle('SaveOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SaveOralDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            content: {
              ...payload,
              classification: payload.classification
                ? Schema.decodeSync(OralClassification)(payload.classification)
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
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
          ReferencedDocumentNotFound: () => Effect.fail(new QuestionReferenceDocumentUnknown()),
        }),
      ),
    )
    .handle('ReleaseOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ReleaseOralDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            reason: payload.reason,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
        }),
      ),
    )
    .handle('VerifyOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          VerifyOralDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            verification: payload.verification,
            noChecksReason: payload.noChecksReason,
          }),
        ),
        Effect.catchTags({
          CompatibilityCheckPending: () => Effect.fail(new CompatibilityCheckRequired()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
          DraftNeedsReview: () => Effect.fail(new OralDraftNeedsReview()),
          DraftVerificationMismatch: () => Effect.fail(new OralDraftVerificationMismatch()),
          UnavailableQuestionReference: () => Effect.fail(new QuestionReferenceUnavailable()),
          UnlocatedQuestionReference: () => Effect.fail(new QuestionReferenceUnlocated()),
        }),
      ),
    )
    .handle('WithdrawOralRevision', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          WithdrawOralRevisionCommand.execute({
            actorId: user.id,
            ...params,
            reason: payload.reason,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          UnwithdrawableRevision: () => Effect.fail(new OralRevisionNotWithdrawable()),
        }),
      ),
    )
    .handle('SetOralQuestionPaths', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetOralQuestionPathsCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            pathIds: payload.pathIds,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          UnavailableQuestionPath: () =>
            Effect.fail(
              new QuestionPathUnavailable({
                message: 'A selected path does not include this oral category.',
              }),
            ),
        }),
      ),
    )
    .handle('ReorderOralQuestion', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ReorderOralQuestionCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            neighborId: payload.neighborId,
            direction: payload.direction,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          InvalidOralStructure: () => Effect.fail(new OralStructureInvalid()),
        }),
      ),
    )
    .handle('AddOralRegionalLink', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AddOralRegionalLinkCommand.execute({
            actorId: user.id,
            link: {
              questionId: params.questionId,
              districtChamberId: payload.districtChamberId,
              recalledSetId: Option.fromNullOr(payload.recalledSetId),
              sourceKind: Option.fromNullOr(payload.sourceKind),
            },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          InvalidOralStructure: () => Effect.fail(new OralStructureInvalid()),
        }),
      ),
    )
    .handle('RemoveOralRegionalLink', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RemoveOralRegionalLinkCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            linkId: params.linkId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
        }),
      ),
    ),
)
