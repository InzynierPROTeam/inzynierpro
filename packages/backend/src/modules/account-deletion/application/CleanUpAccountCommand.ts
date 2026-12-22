import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { XpDataService } from '~backend/modules/learning-xp/application/LearnerDataService.js'
import { NotificationsDataService } from '~backend/modules/notifications/application/LearnerDataService.js'
import { OralStudyDataService } from '~backend/modules/oral-study/application/LearnerDataService.js'
import { PathLearningStateService } from '~backend/modules/path-reset/application/PathLearningStateService.js'
import { AssignmentService } from '~backend/modules/preparation/application/AssignmentService.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StreakDataService } from '~backend/modules/streak/application/LearnerDataService.js'
import { SubmissionsDataService } from '~backend/modules/submissions/application/LearnerDataService.js'
import { WrittenStudyDataService } from '~backend/modules/written-study/application/LearnerDataService.js'

import { AccountDeletionRepository } from './AccountDeletionRepository.js'

export const cleanUpAccount = Effect.fn('AccountDeletion.cleanUpAccount')(function* (
  userId: UserId,
) {
  const transaction = yield* Transaction
  const accountDeletionRepository = yield* AccountDeletionRepository
  const xpDataService = yield* XpDataService
  const notificationsDataService = yield* NotificationsDataService
  const oralStudyDataService = yield* OralStudyDataService
  const assignmentService = yield* AssignmentService
  const staffAccountService = yield* StaffAccountService
  const streakDataService = yield* StreakDataService
  const submissionsDataService = yield* SubmissionsDataService
  const writtenStudyDataService = yield* WrittenStudyDataService

  yield* transaction.run(
    Effect.gen(function* () {
      if (!(yield* accountDeletionRepository.lockAccountPendingDeletion(userId))) {
        return
      }

      const pathIds = yield* assignmentService.lockAssignedPaths(userId)

      yield* Effect.forEach(
        pathIds,
        pathId =>
          PathLearningStateService.use(pathLearningStateService =>
            pathLearningStateService.deletePathLearningState(userId, pathId),
          ),
        {
          discard: true,
        },
      )
      yield* writtenStudyDataService.forgetAccount(userId)
      yield* oralStudyDataService.forgetAccount(userId)
      yield* xpDataService.forgetAccount(userId)
      yield* streakDataService.forgetAccount(userId)
      yield* submissionsDataService.forgetAccount(userId)
      yield* notificationsDataService.forgetAccount(userId)
      yield* staffAccountService.forgetAccount(userId)
      yield* assignmentService.forgetAccount(userId)
      yield* accountDeletionRepository.deleteUser(userId)
    }),
  )
})
