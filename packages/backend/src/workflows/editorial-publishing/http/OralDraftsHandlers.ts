import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ChangeKindMismatch,
  DraftVerificationOutdated,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  OralCategoryNotFound,
  OralDraftConflict,
  OralDraftContentInvalid,
  OralDraftNotVerified,
  OralQuestionNotFound,
} from '@inzpro/api-contracts/modules/oral-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect, Option, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { OralClassification } from '~backend/modules/learning-content/public.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreateOralQuestionCommand from '../application/CreateOralQuestionCommand.js'
import * as DiscardOralDraftCommand from '../application/DiscardOralDraftCommand.js'
import * as OpenOralDraftCommand from '../application/OpenOralDraftCommand.js'
import * as PublishOralDraftCommand from '../application/PublishOralDraftCommand.js'
import * as DraftRequestMapper from './DraftRequestMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralDrafts', handlers =>
  handlers
    .handle('CreateOralQuestion', ({ payload: { recall, ...payload } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateOralQuestionCommand.execute({
            actorId: user.id,
            question: {
              ...payload,
              classification: payload.classification
                ? Schema.decodeSync(OralClassification)(payload.classification)
                : payload.classification,
              references: DraftRequestMapper.toDraftReferences(payload.references),
            },
            recall: Option.fromUndefinedOr(recall),
          }),
        ),
        Effect.catchTags({
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralCategoryNotFound: () => Effect.fail(new OralCategoryNotFound()),
          UnavailableQuestionPath: () =>
            Effect.fail(
              new QuestionPathUnavailable({
                message: 'A selected path does not include this oral category.',
              }),
            ),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
          ReferencedDocumentNotFound: () => Effect.fail(new QuestionReferenceDocumentUnknown()),
        }),
      ),
    )
    .handle('OpenOralDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          OpenOralDraftCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            itemId: Option.fromUndefinedOr(query.workItemId),
          }),
        ),
        Effect.catchTags({
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
        }),
      ),
    )
    .handle('PublishOralDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishOralDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            changeKind: Option.fromNullOr(payload.changeKind),
          }),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
          UnverifiedDraft: () => Effect.fail(new OralDraftNotVerified()),
          OutdatedVerification: () => Effect.fail(new DraftVerificationOutdated()),
          InvalidDraftContent: () => Effect.fail(new OralDraftContentInvalid()),
          MismatchedChangeKind: () => Effect.fail(new ChangeKindMismatch()),
        }),
      ),
    )
    .handle('DiscardOralDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DiscardOralDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: query.version },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
        }),
      ),
    ),
)
