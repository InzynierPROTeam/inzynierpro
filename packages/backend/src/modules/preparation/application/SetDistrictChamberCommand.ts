import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Equal, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { ExamSelection } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { PathOutcome } from '../domain/LearnerPath.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PreparationAccess } from './PreparationAccess.js'
import { DistrictChamberUnavailable } from './PreparationApplicationErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly districtChamberId: Option.Option<DistrictChamberId>
}

export const execute = Effect.fn('Preparation.SetDistrictChamberCommand.execute')(function* ({
  userId,
  pathId,
  districtChamberId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess
  const examSelection = yield* ExamSelection
  const assignmentRepository = yield* AssignmentRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const path = yield* preparationAccess.require(userId, pathId)
      const outcome: PathOutcome = { qualificationPathId: pathId, existing: true, archived: false }
      const current = Option.map(path.districtChamber, chamber => chamber.id)

      if (Equal.equals(districtChamberId, current)) {
        return outcome
      }

      if (Option.isSome(districtChamberId)) {
        yield* examSelection.lockEligibleDistrictChamber(pathId, districtChamberId.value).pipe(
          Effect.catchTags({
            DistrictChamberNotSelectable: () => Effect.fail(new DistrictChamberUnavailable()),
          }),
        )
      }

      yield* assignmentRepository.setDistrictChamber(userId, pathId, districtChamberId)

      return outcome
    }),
  )
})
