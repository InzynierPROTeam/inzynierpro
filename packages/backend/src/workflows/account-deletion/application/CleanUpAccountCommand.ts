import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { GamificationAccountData } from '~backend/modules/gamification/public.js'
import { AccountDeletion, AccountSessions } from '~backend/modules/identity/public.js'
import { MockExamAccountData } from '~backend/modules/mock-exams/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyAccountData } from '~backend/modules/oral-study/public.js'
import { PreparationAccountData } from '~backend/modules/preparation/public.js'
import { StaffAccountData, StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionsAccountData } from '~backend/modules/submissions/public.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('AccountDeletion.CleanUpAccountCommand.execute')(function* (
  userId: UserId,
) {
  const transaction = yield* Transaction
  const accountDeletion = yield* AccountDeletion
  const accountSessions = yield* AccountSessions
  const preparationAccountData = yield* PreparationAccountData
  const mockExamAccountData = yield* MockExamAccountData
  const writtenStudyAccountData = yield* WrittenStudyAccountData
  const oralStudyAccountData = yield* OralStudyAccountData
  const gamificationAccountData = yield* GamificationAccountData
  const submissionsAccountData = yield* SubmissionsAccountData
  const workIntake = yield* WorkIntake
  const notificationAccountData = yield* NotificationAccountData
  const staffAccountData = yield* StaffAccountData
  const staffChanges = yield* StaffChanges

  if (!(yield* transaction.run(accountDeletion.lockPending(userId)))) {
    return false
  }

  yield* accountSessions.revokeAll(userId)

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess

      if (!(yield* accountDeletion.lockPending(userId))) {
        return false
      }

      const pathIds = yield* preparationAccountData.lockAssignedPaths(userId)

      for (const pathId of pathIds) {
        yield* mockExamAccountData.resetPath(userId, pathId)
        yield* writtenStudyAccountData.resetPath(userId, pathId)
        yield* oralStudyAccountData.resetPath(userId, pathId)
        yield* preparationAccountData.resetPath(userId, pathId)
      }

      yield* writtenStudyAccountData.forgetAccount(userId)
      yield* oralStudyAccountData.forgetAccount(userId)
      yield* gamificationAccountData.forgetAccount(userId)
      const written = yield* submissionsAccountData.forgetAccount(userId)

      yield* workIntake.openPersonalDataCheck(written)
      yield* notificationAccountData.forgetAccount(userId)
      yield* staffAccountData.forgetAccount(userId)
      yield* preparationAccountData.forgetAccount(userId)
      yield* accountDeletion.deleteUser(userId)

      return true
    }),
  )
})
