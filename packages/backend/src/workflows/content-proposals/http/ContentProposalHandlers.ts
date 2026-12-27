import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { CompatibilityFlagNotFound } from '@inzpro/api-contracts/modules/content-proposals/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ClearCompatibilityFlagCommand from '../application/ClearCompatibilityFlagCommand.js'
import * as GetContentProposalQuery from '../application/GetContentProposalQuery.js'
import * as ContentProposalResponseMapper from './ContentProposalResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ContentProposals', handlers =>
  handlers
    .handle('GetContentProposal', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetContentProposalQuery.execute({ actorId: user.id, revisionId: params.revisionId }),
        ),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, ContentProposalResponseMapper.toContentProposal)),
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
