import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { ChamberRecords, type UpdatedChamber } from '~backend/modules/qualifications/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

type Input = {
  readonly actorId: UserId
  readonly chamber: Option.Option<typeof UpdatedChamber.Type>
}

export const execute = Effect.fn('ChamberUpdateProposals.ReadChamberDataQuery.execute')(function* ({
  actorId,
  chamber,
}: Input) {
  const staffAccess = yield* StaffAccess
  const chamberRecords = yield* ChamberRecords

  yield* staffAccess.require(actorId, chambersManagePermission)

  return {
    chambers: yield* chamberRecords.chambers,
    details: Option.isSome(chamber)
      ? Option.some(yield* chamberRecords.details(chamber.value))
      : Option.none(),
  }
})
