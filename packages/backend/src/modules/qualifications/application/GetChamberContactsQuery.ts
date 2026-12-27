import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'

import type { ChamberOwner } from '../domain/ManagedContacts.js'
import { ManagedContactReader } from './ports/ManagedContactReader.js'

type Input = {
  readonly actorId: UserId
  readonly owner: ChamberOwner
}

export const execute = Effect.fn('Qualifications.GetChamberContactsQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const managedContactReader = yield* ManagedContactReader

  yield* staffAccess.require(input.actorId, chambersManagePermission)

  return yield* managedContactReader.contacts(input.owner)
})
