import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { GamificationAccountData } from '~backend/modules/gamification/public.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyDataService } from '~backend/modules/oral-study/public.js'
import { PathLearningStateService } from '~backend/modules/path-reset/public.js'
import { PreparationAccountData } from '~backend/modules/preparation/public.js'
import { StaffAccountData } from '~backend/modules/staff/public.js'
import { SubmissionsAccountData } from '~backend/modules/submissions/public.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'

export const execute = Effect.fn('CleanUpAccountCommand.execute')(function* (userId: UserId) {
  const transaction = yield* Transaction
  const accountDeletion = yield* AccountDeletion
  const preparationAccountData = yield* PreparationAccountData
  const pathLearningStateService = yield* PathLearningStateService
  const writtenStudyAccountData = yield* WrittenStudyAccountData
  const oralStudyDataService = yield* OralStudyDataService
  const gamificationAccountData = yield* GamificationAccountData
  const submissionsAccountData = yield* SubmissionsAccountData
  const notificationAccountData = yield* NotificationAccountData
  const staffAccountData = yield* StaffAccountData

  return yield* transaction.run(
    Effect.gen(function* () {
      if (!(yield* accountDeletion.lockPending(userId))) {
        return false
      }

      const pathIds = yield* preparationAccountData.lockAssignedPaths(userId)

      for (const pathId of pathIds) {
        yield* pathLearningStateService.deletePathLearningState(userId, pathId)
      }

      yield* writtenStudyAccountData.forgetAccount(userId)
      yield* oralStudyDataService.forgetAccount(userId)
      yield* gamificationAccountData.forgetAccount(userId)
      yield* submissionsAccountData.forgetAccount(userId)
      yield* notificationAccountData.forgetAccount(userId)
      yield* staffAccountData.forgetAccount(userId)
      yield* preparationAccountData.forgetAccount(userId)
      yield* accountDeletion.deleteUser(userId)

      return true
    }),
  )
})
