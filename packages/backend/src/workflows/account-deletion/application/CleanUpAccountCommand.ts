import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { XpDataService } from '~backend/modules/learning-xp/public.js'
import { LearnerMockExamData } from '~backend/modules/mock-exams/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyDataService } from '~backend/modules/oral-study/public.js'
import { AssignmentService } from '~backend/modules/preparation/public.js'
import { ChecklistDataService } from '~backend/modules/qualification-process/public.js'
import { StaffAccountData } from '~backend/modules/staff/public.js'
import { StreakDataService } from '~backend/modules/streak/public.js'
import { SubmissionsDataService } from '~backend/modules/submissions/public.js'
import { LearnerWrittenData } from '~backend/modules/written-study/public.js'

export const execute = Effect.fn('CleanUpAccountCommand.execute')(function* (userId: UserId) {
  const transaction = yield* Transaction
  const accountDeletion = yield* AccountDeletion
  const assignmentService = yield* AssignmentService
  const learnerMockExamData = yield* LearnerMockExamData
  const learnerWrittenData = yield* LearnerWrittenData
  const oralStudyDataService = yield* OralStudyDataService
  const checklistDataService = yield* ChecklistDataService
  const xpDataService = yield* XpDataService
  const streakDataService = yield* StreakDataService
  const submissionsDataService = yield* SubmissionsDataService
  const notificationAccountData = yield* NotificationAccountData
  const staffAccountData = yield* StaffAccountData

  return yield* transaction.run(
    Effect.gen(function* () {
      if (!(yield* accountDeletion.lockPending(userId))) {
        return false
      }

      const pathIds = yield* assignmentService.lockAssignedPaths(userId)

      for (const pathId of pathIds) {
        yield* learnerMockExamData.resetPath(userId, pathId)
        yield* learnerWrittenData.resetPath(userId, pathId)
        yield* oralStudyDataService.resetPath(userId, pathId)
        yield* checklistDataService.resetPath(userId, pathId)
      }

      yield* learnerWrittenData.forgetAccount(userId)
      yield* oralStudyDataService.forgetAccount(userId)
      yield* xpDataService.forgetAccount(userId)
      yield* streakDataService.forgetAccount(userId)
      yield* submissionsDataService.forgetAccount(userId)
      yield* notificationAccountData.forgetAccount(userId)
      yield* staffAccountData.forgetAccount(userId)
      yield* assignmentService.forgetAccount(userId)
      yield* accountDeletion.deleteUser(userId)

      return true
    }),
  )
})
