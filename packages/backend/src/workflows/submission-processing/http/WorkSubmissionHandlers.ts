import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { RecalledQuestionPosition } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import * as SharedPreviewResponseMapper from '~backend/modules/editorial-work/http/SharedPreviewResponseMapper.js'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withOffsetPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as AssessRecallCommand from '../application/AssessRecallCommand.js'
import * as ChangeWorkStatusCommand from '../application/ChangeWorkStatusCommand.js'
import * as DetachSourceCommand from '../application/DetachSourceCommand.js'
import * as GetOriginalQuery from '../application/GetOriginalQuery.js'
import * as ListWorkRedactionsQuery from '../application/ListWorkRedactionsQuery.js'
import * as ListWorkSourcesQuery from '../application/ListWorkSourcesQuery.js'
import * as MergeWorkCommand from '../application/MergeWorkCommand.js'
import * as MoveSourceCommand from '../application/MoveSourceCommand.js'
import * as RedactFieldCommand from '../application/RedactFieldCommand.js'
import * as RestoreFieldCommand from '../application/RestoreFieldCommand.js'
import * as WorkSourceResponseMapper from './WorkSourceResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'WorkSubmissions', handlers =>
  handlers
    .handle('ListWorkSources', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWorkSourcesQuery.execute({ actorId: user.id, itemId: params.id, page: query }),
        ),
        Effect.flatMap(
          withOffsetPageContentAssetAddresses(
            SharedPreviewResponseMapper.previewContents,
            WorkSourceResponseMapper.toWorkSourceResponse,
          ),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ListWorkRedactions', ({ params, query }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ListWorkRedactionsQuery.execute({ actorId: user.id, itemId: params.id, page: query }),
        ),
        Effect.map(page => mapOffsetPage(page, WorkSourceResponseMapper.toWorkRedactionResponse)),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('GetOriginal', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetOriginalQuery.execute({
            actorId: user.id,
            itemId: params.id,
            redactionId: params.redactionId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('ChangeWorkStatus', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ChangeWorkStatusCommand.execute({
            actorId: user.id,
            itemId: params.id,
            status: payload.status,
            reply: Option.fromNullOr(payload.reply),
            overrides: payload.overrides,
          }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          SubmissionNotFound: () => Effect.fail(new WorkConflict()),
          SubmissionReopenBlocked: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('MoveSource', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          MoveSourceCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          SubmissionNotFound: () => Effect.fail(new WorkConflict()),
          SubmissionReopenBlocked: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('MergeWork', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          MergeWorkCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          SubmissionNotFound: () => Effect.fail(new WorkConflict()),
          SubmissionReopenBlocked: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('DetachSource', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DetachSourceCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
          SubmissionNotFound: () => Effect.fail(new WorkConflict()),
          SubmissionReopenBlocked: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('AssessRecall', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          AssessRecallCommand.execute({
            actorId: user.id,
            itemId: params.id,
            ...payload,
            position: RecalledQuestionPosition.make(payload.position),
            questionId: Option.fromNullOr(payload.questionId),
          }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('RedactField', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RedactFieldCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('RestoreField', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RestoreFieldCommand.execute({ actorId: user.id, itemId: params.id, ...payload }),
        ),
        Effect.as({ id: params.id }),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    ),
)
