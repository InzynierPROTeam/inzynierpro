import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ChangeKindMismatch,
  DraftVerificationOutdated,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import {
  QuestionDocumentNotFound,
  WrittenDraftConflict,
  WrittenDraftContentInvalid,
  WrittenDraftNotVerified,
  WrittenQuestionNotFound,
} from '@inzpro/api-contracts/modules/written-content/errors'
import { Effect, Option, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { WrittenClassification } from '~backend/modules/learning-content/public.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CreateWrittenQuestionCommand from '../application/CreateWrittenQuestionCommand.js'
import * as DiscardWrittenDraftCommand from '../application/DiscardWrittenDraftCommand.js'
import * as OpenWrittenDraftCommand from '../application/OpenWrittenDraftCommand.js'
import * as PublishWrittenDraftCommand from '../application/PublishWrittenDraftCommand.js'
import * as DraftRequestMapper from './DraftRequestMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenDrafts', handlers =>
  handlers
    .handle('CreateWrittenQuestion', ({ payload: { recall, ...payload } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateWrittenQuestionCommand.execute({
            actorId: user.id,
            question: {
              ...payload,
              classification: payload.classification
                ? Schema.decodeSync(WrittenClassification)(payload.classification)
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
          QuestionDocumentNotFound: () => Effect.fail(new QuestionDocumentNotFound()),
          UnavailableQuestionPath: () => Effect.fail(new QuestionPathUnavailable()),
          ContentImageNotFound: () => Effect.fail(new QuestionImageUnknown()),
          ReferencedDocumentNotFound: () => Effect.fail(new QuestionReferenceDocumentUnknown()),
        }),
      ),
    )
    .handle('OpenWrittenDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          OpenWrittenDraftCommand.execute({
            actorId: user.id,
            questionId: params.questionId,
            itemId: Option.fromUndefinedOr(query.workItemId),
          }),
        ),
        Effect.catchTags({
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
        }),
      ),
    )
    .handle('PublishWrittenDraft', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishWrittenDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: payload.version },
            changeKind: Option.fromNullOr(payload.changeKind),
          }),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
          UnverifiedDraft: () => Effect.fail(new WrittenDraftNotVerified()),
          OutdatedVerification: () => Effect.fail(new DraftVerificationOutdated()),
          InvalidDraftContent: () => Effect.fail(new WrittenDraftContentInvalid()),
          MismatchedChangeKind: () => Effect.fail(new ChangeKindMismatch()),
        }),
      ),
    )
    .handle('DiscardWrittenDraft', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DiscardWrittenDraftCommand.execute({
            actorId: user.id,
            target: { ...params, version: query.version },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
        }),
      ),
    ),
)
