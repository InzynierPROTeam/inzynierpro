import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { ManagedProcessReader } from './ports/ManagedProcessReader.js'

type Input = {
  readonly actorId: UserId
  readonly generalChamberId: GeneralChamberId
}

export const execute = Effect.fn('Qualifications.GetChamberProcessQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const managedProcessReader = yield* ManagedProcessReader

  yield* staffAccess.require(input.actorId, chambersManagePermission)

  return yield* managedProcessReader.process(input.generalChamberId)
})
