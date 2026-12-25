import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ChangeKindMismatch,
  QuestionImageUnknown,
  QuestionPathUnavailable,
  QuestionReferenceDocumentUnknown,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import {
  QuestionDocumentNotFound,
  WrittenDraftConflict,
  WrittenDraftNotVerified,
  WrittenQuestionNotFound,
} from '@inzpro/api-contracts/modules/written-content/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { createWrittenQuestion } from '~backend/modules/work-drafts/application/CreateWrittenQuestionCommand.js'
import { openWrittenDraft } from '~backend/modules/work-drafts/application/OpenWrittenDraftCommand.js'
import { publishWrittenDraft } from '~backend/modules/work-drafts/application/PublishWrittenDraftCommand.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { toDraftReferences } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WrittenDrafts', handlers =>
  handlers
    .handle('CreateWrittenQuestion', ({ payload: { recall, ...payload } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          createWrittenQuestion(
            user.id,
            { ...payload, references: toDraftReferences(payload.references) },
            Option.fromUndefinedOr(recall),
          ),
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
          openWrittenDraft(user.id, params.questionId, Option.fromUndefinedOr(query.workItemId)),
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
          publishWrittenDraft(
            user.id,
            { ...params, version: payload.version },
            Option.fromNullOr(payload.changeKind),
          ),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WrittenQuestionNotFound: () => Effect.fail(new WrittenQuestionNotFound()),
          StaleDraft: () => Effect.fail(new WrittenDraftConflict()),
          UnverifiedDraft: () => Effect.fail(new WrittenDraftNotVerified()),
          MismatchedChangeKind: () => Effect.fail(new ChangeKindMismatch()),
        }),
      ),
    ),
)
