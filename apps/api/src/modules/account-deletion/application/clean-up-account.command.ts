import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { XpRepository } from '~api/modules/learning-xp/application/learning-xp.repository.js'
import { NotificationsRepository } from '~api/modules/notifications/application/notifications.repository.js'
import { OralStudyRepository } from '~api/modules/oral-study/application/oral-study.repository.js'
import { deletePathLearningState } from '~api/modules/path-reset/application/path-learning-state.service.js'
import { PreparationRepository } from '~api/modules/preparation/application/preparation.repository.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'
import { StreakRepository } from '~api/modules/streak/application/streak.repository.js'
import { SubmissionsRepository } from '~api/modules/submissions/application/submissions.repository.js'
import { StudyRepository } from '~api/modules/written-study/application/study.repository.js'

import { AccountDeletionRepository } from './account-deletion.repository.js'

export const cleanUpAccount = Effect.fn('AccountDeletion.cleanUpAccount')(function* (
  userId: UserId,
) {
  const transaction = yield* Transaction
  const accountDeletionRepository = yield* AccountDeletionRepository
  const preparationRepository = yield* PreparationRepository
  const studyRepository = yield* StudyRepository
  const oralStudyRepository = yield* OralStudyRepository
  const xpRepository = yield* XpRepository
  const streakRepository = yield* StreakRepository
  const submissionsRepository = yield* SubmissionsRepository
  const notificationsRepository = yield* NotificationsRepository
  const staffRepository = yield* StaffRepository

  yield* transaction.run(
    Effect.gen(function* () {
      if (!(yield* accountDeletionRepository.lockAccountPendingDeletion(userId))) {
        return
      }

      const pathIds = yield* preparationRepository.lockAssignedPaths(userId)

      yield* Effect.forEach(pathIds, pathId => deletePathLearningState(userId, pathId), {
        discard: true,
      })
      yield* studyRepository.deleteNotesAndFavorites(userId)
      yield* oralStudyRepository.deleteNotesAndFavorites(userId)
      yield* xpRepository.deleteAccountXp(userId)
      yield* streakRepository.deleteAccountStreak(userId)
      yield* submissionsRepository.deleteExamFeedback(userId)
      yield* submissionsRepository.anonymizeAuthor(userId)
      yield* notificationsRepository.deleteAccountNotifications(userId)
      yield* staffRepository.removeAccount(userId)
      yield* preparationRepository.deleteAssignments(userId)
      yield* accountDeletionRepository.deleteUser(userId)
    }),
  )
})
