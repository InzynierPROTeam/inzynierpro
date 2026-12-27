import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  ChamberRecords,
  ChamberUpdateProposalLookup,
  isSameChamberUpdate,
} from '~backend/modules/qualifications/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

const sameRecord = Option.makeEquivalence(isSameChamberUpdate)

export const execute = Effect.fn('ChamberUpdateProposals.GetChamberUpdateProposalQuery.execute')(
  function* ({ actorId, itemId }: Input) {
    const staffAccess = yield* StaffAccess
    const chamberUpdateProposalLookup = yield* ChamberUpdateProposalLookup
    const chamberRecords = yield* ChamberRecords

    yield* staffAccess.require(actorId, workItemsHandlePermission)

    const proposal = yield* chamberUpdateProposalLookup.find(itemId)

    if (Option.isNone(proposal)) {
      return Option.none()
    }

    const record = yield* chamberRecords.read(proposal.value.change).pipe(
      Effect.asSome,
      Effect.catchTag('ChamberRecordNotFound', () => Effect.succeedNone),
    )

    return Option.some({
      ...proposal.value,
      recordName: Option.flatMap(record, found => found.name),
      isOutdated: !Option.exists(record, found => sameRecord(found.current, proposal.value.before)),
    })
  },
)
