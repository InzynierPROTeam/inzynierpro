import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { type ExamPart, oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, Effect, Option } from 'effect'
import { type CompletedRound, LearningAchievement } from '~backend/modules/gamification/public.js'
import {
  DailyPlans,
  type LearningRoundProgress,
  roundToClose,
} from '~backend/modules/learning/public.js'

import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../ports/StudyProgressRepository.js'

type RegularAnswer = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
  readonly examAt: DateTime.Utc
  readonly answeredAt: DateTime.Utc
}

export const advanceStudyProgress = Effect.fn('OralStudy.StudyProgress.advanceStudyProgress')(
  function* ({ userId, pathId, questionId, oralRevisionId, examAt, answeredAt }: RegularAnswer) {
    const studyMaterialReader = yield* StudyMaterialReader
    const studyProgressRepository = yield* StudyProgressRepository
    const dailyPlans = yield* DailyPlans
    const completedRounds: Array<CompletedRound> = []
    const achievements: Array<LearningAchievement> = []

    const closeFinishedRound = Effect.fnUntraced(function* (progress: LearningRoundProgress) {
      const closing = roundToClose(progress)

      if (Option.isSome(closing)) {
        completedRounds.push({ part: oralExamAccess, round: closing.value.round })
        yield* studyProgressRepository.storeRound(userId, pathId, closing.value.next)
      }
    })

    yield* closeFinishedRound(yield* studyMaterialReader.learningRound(userId, pathId))

    const before = yield* studyMaterialReader.learningRound(userId, pathId)
    const part: ExamPart = oralExamAccess
    const plan = { userId, pathId, part, now: answeredAt }

    yield* dailyPlans.freeze({ ...plan, examAt, progress: before })
    yield* studyProgressRepository.cover(userId, pathId, questionId, oralRevisionId, before.round)

    const after = yield* studyMaterialReader.learningRound(userId, pathId)

    if (yield* dailyPlans.recordAnswer({ ...plan, coverage: { before, after } })) {
      achievements.push(LearningAchievement.CompletedDailyPlan())
    }

    yield* closeFinishedRound(after)

    return { completedRounds, achievements }
  },
)
