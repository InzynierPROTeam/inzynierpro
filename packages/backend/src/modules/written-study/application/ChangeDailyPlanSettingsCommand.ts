import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import type { DailyPlanSettingsChange } from '~backend/modules/daily-plan/domain/DailyPlanModel.js'
import {
  changedDailyPlanSettings,
  replanDailyPlan,
} from '~backend/modules/daily-plan/domain/DailyPlanRules.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { WrittenDailyPlanService } from '~backend/modules/written-study/application/DailyPlanService.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'

export const changeDailyPlanSettings = Effect.fn('Study.changeDailyPlanSettings')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  change: DailyPlanSettingsChange,
) {
  const studyReader = yield* StudyReader
  const studyRepository = yield* StudyRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const writtenDailyPlanService = yield* WrittenDailyPlanService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })
      const examAt = goal.writtenAt
      const now = yield* DateTime.now

      const changed = yield* changedDailyPlanSettings({
        now,
        examAt,
        current: yield* studyReader.dailyPlanSettings(userId, pathId),
        ...change,
      })

      if (Option.isSome(changed)) {
        const settings = changed.value
        yield* studyRepository.appendDailyPlanSettings(userId, pathId, settings)

        const today = yield* studyReader.dailyPlan(userId, pathId, studyDayOf(now).start)

        if (Option.isSome(today)) {
          yield* studyRepository.replanDailyPlan(
            userId,
            pathId,
            replanDailyPlan({ now, examAt, record: today.value, settings }),
          )
        }
      }

      return yield* writtenDailyPlanService.currentDailyPlan(userId, pathId, examAt, now)
    }),
  )
})
