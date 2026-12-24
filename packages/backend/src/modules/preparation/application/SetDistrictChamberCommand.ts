import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Equal, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { DistrictChamberUnavailable } from '~backend/modules/preparation/domain/Errors.js'
import { ExamSelection } from '~backend/modules/qualifications/public.js'

import { requirePathAccess } from './PathAccessPolicy.js'
import { PreparationRepository } from './PreparationRepository.js'

export const setDistrictChamber = Effect.fn('Preparation.setDistrictChamber')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  districtChamberId: Option.Option<DistrictChamberId>,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const examSelection = yield* ExamSelection
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const path = yield* requirePathAccess(userId, pathId)
      const result = { qualificationPathId: pathId, existing: true, archived: false }

      if (
        Equal.equals(
          districtChamberId,
          Option.map(path.districtChamber, chamber => chamber.id),
        )
      ) {
        return result
      }

      if (Option.isSome(districtChamberId)) {
        yield* examSelection.lockEligibleDistrictChamber(pathId, districtChamberId.value).pipe(
          Effect.catchTags({
            DistrictChamberNotSelectable: () => Effect.fail(new DistrictChamberUnavailable()),
          }),
        )
      }

      yield* preparationRepository.setDistrictChamber(userId, pathId, districtChamberId)

      return result
    }),
  )
})
