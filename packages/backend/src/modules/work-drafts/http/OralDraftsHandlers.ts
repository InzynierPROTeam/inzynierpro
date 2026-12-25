import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ChangeKindMismatch,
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
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { createOralQuestionDraft } from '~backend/modules/work-drafts/application/CreateOralQuestionDraftCommand.js'
import { openOralDraft } from '~backend/modules/work-drafts/application/OpenOralDraftCommand.js'
import { publishOralDraft } from '~backend/modules/work-drafts/application/PublishOralDraftCommand.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { toDraftReferences } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'OralDrafts', handlers =>
  handlers
    .handle('CreateOralQuestion', ({ payload: { recall, ...payload } }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          createOralQuestionDraft(
            user.id,
            { ...payload, references: toDraftReferences(payload.references) },
            Option.fromUndefinedOr(recall),
          ),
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
          openOralDraft(user.id, params.questionId, Option.fromUndefinedOr(query.workItemId)),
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
          publishOralDraft(
            user.id,
            { ...params, version: payload.version },
            Option.fromNullOr(payload.changeKind),
          ),
        ),
        Effect.map(item => ({ workItemId: Option.getOrNull(item) })),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          OralQuestionNotFound: () => Effect.fail(new OralQuestionNotFound()),
          StaleDraft: () => Effect.fail(new OralDraftConflict()),
          UnverifiedDraft: () => Effect.fail(new OralDraftNotVerified()),
          InvalidDraftContent: () => Effect.fail(new OralDraftContentInvalid()),
          MismatchedChangeKind: () => Effect.fail(new ChangeKindMismatch()),
        }),
      ),
    ),
)
