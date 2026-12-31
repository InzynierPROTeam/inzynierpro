import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PublicationBatchConflict } from '@inzpro/api-contracts/modules/publication-batches/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ListPublicationBatchesQuery from '../application/ListPublicationBatchesQuery.js'
import * as PublishBatchCommand from '../application/PublishBatchCommand.js'

export const layer = HttpApiBuilder.group(ServerApi, 'PublicationBatches', handlers =>
  handlers
    .handle('PublishBatch', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          PublishBatchCommand.execute({
            actorId: user.id,
            ...payload,
            drafts: payload.drafts.map(draft => ({
              ...draft,
              changeKind: Option.fromNullOr(draft.changeKind),
            })),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          PublicationSelectionChanged: () => Effect.fail(new PublicationBatchConflict()),
          OralQuestionNotFound: () => Effect.fail(new PublicationBatchConflict()),
          WrittenQuestionNotFound: () => Effect.fail(new PublicationBatchConflict()),
          StaleDraft: () => Effect.fail(new PublicationBatchConflict()),
          UnverifiedDraft: () => Effect.fail(new PublicationBatchConflict()),
          OutdatedVerification: () => Effect.fail(new PublicationBatchConflict()),
          InvalidDraftContent: () => Effect.fail(new PublicationBatchConflict()),
          MismatchedChangeKind: () => Effect.fail(new PublicationBatchConflict()),
        }),
      ),
    )
    .handle('ListPublicationBatches', ({ query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListPublicationBatchesQuery.execute({ actorId: user.id, page: query }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    ),
)
