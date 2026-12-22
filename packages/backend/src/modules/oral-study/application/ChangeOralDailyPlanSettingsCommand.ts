import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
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
import { OralDailyPlanService } from '~backend/modules/oral-study/application/OralDailyPlanService.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import { oralExamAt } from '~backend/modules/oral-study/domain/OralExamDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const changeOralDailyPlanSettings = Effect.fn('Study.changeOralDailyPlanSettings')(
  function* (userId: UserId, pathId: QualificationPathId, change: DailyPlanSettingsChange) {
    const oralStudyReader = yield* OralStudyReader
    const oralStudyRepository = yield* OralStudyRepository
    const transaction = yield* Transaction
    const userLockService = yield* UserLockService

    return yield* transaction.run(
      Effect.gen(function* () {
        const oralDailyPlanService = yield* OralDailyPlanService

        yield* userLockService.lockUser(userId)
        const { goal } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
        const examAt = oralExamAt(goal)
        const now = yield* DateTime.now

        const changed = yield* changedDailyPlanSettings({
          now,
          examAt,
          current: yield* oralStudyReader.dailyPlanSettings(userId, pathId),
          ...change,
        })

        if (Option.isSome(changed)) {
          const settings = changed.value
          yield* oralStudyRepository.appendDailyPlanSettings(userId, pathId, settings)

          const today = yield* oralStudyReader.dailyPlan(userId, pathId, studyDayOf(now).start)

          if (Option.isSome(today)) {
            yield* oralStudyRepository.replanDailyPlan(
              userId,
              pathId,
              replanDailyPlan({ now, examAt, record: today.value, settings }),
            )
          }
        }

        return yield* oralDailyPlanService.currentOralDailyPlan(userId, pathId, examAt, now)
      }),
    )
  },
)
