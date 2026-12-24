import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { ChamberContacts } from '~backend/modules/qualifications/public.js'

import { requirePathAccess } from './PathAccessPolicy.js'

export const getMyChamber = Effect.fn('Preparation.getMyChamber')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const assignment = yield* requirePathAccess(userId, pathId)
  const chamberContacts = yield* ChamberContacts

  return yield* chamberContacts.forPath(
    pathId,
    Option.map(assignment.districtChamber, chamber => chamber.id),
  )
})
