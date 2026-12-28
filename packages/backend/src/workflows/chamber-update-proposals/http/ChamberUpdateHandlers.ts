import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { ChamberUpdateOutdated } from '@inzpro/api-contracts/modules/chamber-updates/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ApplyChamberUpdateCommand from '../application/ApplyChamberUpdateCommand.js'
import * as GetChamberUpdateProposalQuery from '../application/GetChamberUpdateProposalQuery.js'
import * as RejectChamberUpdateCommand from '../application/RejectChamberUpdateCommand.js'
import * as ChamberUpdateResponseMapper from './ChamberUpdateResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ChamberUpdates', handlers =>
  handlers
    .handle('GetChamberUpdateProposal', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetChamberUpdateProposalQuery.execute({ actorId: user.id, itemId: params.itemId }),
        ),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, ChamberUpdateResponseMapper.toResponse)),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('ApplyChamberUpdate', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          ApplyChamberUpdateCommand.execute({ actorId: user.id, itemId: params.itemId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
          ChamberUpdateOutdated: () => Effect.fail(new ChamberUpdateOutdated()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    )
    .handle('RejectChamberUpdate', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RejectChamberUpdateCommand.execute({ actorId: user.id, itemId: params.itemId }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          WorkItemNotFound: () => Effect.fail(new WorkConflict()),
          WorkChangeRefused: () => Effect.fail(new WorkConflict()),
        }),
      ),
    ),
)
