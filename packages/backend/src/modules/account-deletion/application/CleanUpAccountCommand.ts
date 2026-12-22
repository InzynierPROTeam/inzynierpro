import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { XpDataService } from '~api/modules/learning-xp/application/learner-data.service.js'
import { NotificationsDataService } from '~api/modules/notifications/application/learner-data.service.js'
import { OralStudyDataService } from '~api/modules/oral-study/application/learner-data.service.js'
import { PathLearningStateService } from '~api/modules/path-reset/application/path-learning-state.service.js'
import { AssignmentService } from '~api/modules/preparation/application/assignment.service.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StreakDataService } from '~api/modules/streak/application/learner-data.service.js'
import { SubmissionsDataService } from '~api/modules/submissions/application/learner-data.service.js'
import { WrittenStudyDataService } from '~api/modules/written-study/application/learner-data.service.js'

import { AccountDeletionRepository } from './account-deletion.repository.js'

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
