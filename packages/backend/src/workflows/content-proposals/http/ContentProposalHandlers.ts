import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  ImageDecisionRefused,
  CompatibilityFlagNotFound,
} from '@inzpro/api-contracts/modules/content-proposals/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ClearCompatibilityFlagCommand from '../application/ClearCompatibilityFlagCommand.js'
import * as GetContentProposalQuery from '../application/GetContentProposalQuery.js'
import * as GetEditorialQueuesQuery from '../application/GetEditorialQueuesQuery.js'
import * as ImageRequestCommand from '../application/ImageRequestCommand.js'
import * as ContentProposalResponseMapper from './ContentProposalResponseMapper.js'
import * as ImageRequestResponseMapper from './ImageRequestResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentProposals', handlers =>
  handlers
    .handle('GetEditorialQueues', ({ payload }) =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser

        return yield* GetEditorialQueuesQuery.execute({ actorId: currentUser.id, payload })
      }).pipe(
        Effect.catchTag('StaffPermissionMissing', () => Effect.fail(new StaffPermissionRequired())),
      ),
    )
    .handle('ListImageRequests', ({ params }) =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        yield* (yield* StaffAccess).require(currentUser.id, contentVerifyPermission)

        return (yield* (yield* DraftReviewService).images(params)).map(
          ImageRequestResponseMapper.toImageRequestResponse,
        )
      }).pipe(
        Effect.catchTag('StaffPermissionMissing', () => Effect.fail(new StaffPermissionRequired())),
      ),
    )
    .handle('DecideImageRequest', ({ payload }) =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        yield* (yield* StaffAccess).require(currentUser.id, contentVerifyPermission)

        const result = yield* ImageRequestCommand.execute({
          ...payload,
          actorId: currentUser.id,
        })

        if (Option.isNone(result)) {
          return yield* new ImageDecisionRefused()
        }

        return ImageRequestResponseMapper.toImageRequestResponse(result.value)
      }).pipe(
        Effect.catchTag('StaffPermissionMissing', () => Effect.fail(new StaffPermissionRequired())),
      ),
    )
    .handle('GetContentProposal', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetContentProposalQuery.execute({ actorId: user.id, revisionId: params.revisionId }),
        ),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, ContentProposalResponseMapper.toResponse)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ClearCompatibilityFlag', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ClearCompatibilityFlagCommand.execute({
            actorId: user.id,
            revisionId: params.revisionId,
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          CompatibilityFlagNotFound: () => Effect.fail(new CompatibilityFlagNotFound()),
        }),
      ),
    ),
)
