import type { Uuid } from '@inzpro/domain/common/id'
import { chambersManagePermission } from '@inzpro/domain/common/permission'
import {
  type ChamberOwnerKind,
  districtChamberOwner,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Effect, Option } from 'effect'
import type { ChamberList } from '~backend/modules/qualifications/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as ProposeChamberUpdateCommand from '../application/ProposeChamberUpdateCommand.js'
import * as ReadChamberDataQuery from '../application/ReadChamberDataQuery.js'
import * as ChamberDataMapper from './ChamberDataMapper.js'
import { ChamberDataToolkit } from './ChamberDataToolkit.js'

export const refusals = {
  permission: `This account does not have the ${chambersManagePermission} permission.`,
  record: 'The chamber, record, stage or exam session does not exist. Call read_chamber_data.',
}

type ListedChamber = {
  readonly kind: ChamberOwnerKind
  readonly id: Uuid
  readonly shortName: string
}

const listed = ({
  generalChambers,
  districtChambers,
}: ChamberList): ReadonlyArray<ListedChamber> => [
  ...generalChambers.map(({ id, shortName }): ListedChamber => ({
    kind: generalChamberOwner,
    id,
    shortName,
  })),
  ...districtChambers.map(({ id, shortName }): ListedChamber => ({
    kind: districtChamberOwner,
    id,
    shortName,
  })),
]

export const layer = ChamberDataToolkit.toLayer({
  read_chamber_data: ({ chamber }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff

      const { chambers, details } = yield* ReadChamberDataQuery.execute({
        actorId: userId,
        chamber: Option.fromUndefinedOr(chamber),
      })

      const described =
        chamber !== undefined && Option.isSome(details)
          ? { details: ChamberDataMapper.toDetails(chamber, details.value) }
          : {}

      return { chambers: listed(chambers), ...described }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(refusals.permission),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  propose_chamber_update: ({ change }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      const proposalLimits = yield* ProposalLimits
      yield* proposalLimits.take(userId)

      const { itemId } = yield* ProposeChamberUpdateCommand.execute({
        actorId: userId,
        change: ChamberDataMapper.toChange(change),
      })

      return { workItemId: itemId }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse(refusals.permission),
        ChamberRecordNotFound: () => refuse(refusals.record),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
