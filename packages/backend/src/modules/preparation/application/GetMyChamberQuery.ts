import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { ChamberContacts } from '~backend/modules/qualifications/public.js'

import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Preparation.GetMyChamberQuery.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  const chamberContacts = yield* ChamberContacts
  const path = yield* preparationAccess.require(userId, pathId)

  return yield* chamberContacts.forPath(
    pathId,
    Option.map(path.districtChamber, chamber => chamber.id),
  )
})
