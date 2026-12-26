import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { type ExamPart, oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, Effect } from 'effect'
import { type CompletedRound, LearningAchievement } from '~backend/modules/gamification/public.js'
import {
  closesPlannedRound,
  currentLearningRound,
  DailyPlans,
  type LearningRoundNumber,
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

export const advanceStudyProgress = Effect.fn('StudyProgress.advanceStudyProgress')(function* ({
  userId,
  pathId,
  questionId,
  oralRevisionId,
  examAt,
  answeredAt,
}: RegularAnswer) {
  const studyMaterialReader = yield* StudyMaterialReader
  const studyProgressRepository = yield* StudyProgressRepository
  const dailyPlans = yield* DailyPlans
  const completedRounds: Array<CompletedRound> = []
  const achievements: Array<LearningAchievement> = []

  const closeRound = Effect.fnUntraced(function* (
    round: LearningRoundNumber,
    next: LearningRoundNumber,
  ) {
    completedRounds.push({ part: oralExamAccess, round })
    yield* studyProgressRepository.storeRound(userId, pathId, next)
  })

  const stored = yield* studyMaterialReader.learningRound(userId, pathId)

  if (currentLearningRound(stored) !== stored.round) {
    yield* closeRound(stored.round, currentLearningRound(stored))
  }

  const before = yield* studyMaterialReader.learningRound(userId, pathId)
  const part: ExamPart = oralExamAccess
  const plan = { userId, pathId, part, now: answeredAt }

  yield* dailyPlans.freeze({ ...plan, examAt, progress: before })
  yield* studyProgressRepository.cover(userId, pathId, questionId, oralRevisionId, before.round)

  const after = yield* studyMaterialReader.learningRound(userId, pathId)

  if (yield* dailyPlans.recordAnswer({ ...plan, coverage: { before, after } })) {
    achievements.push(LearningAchievement.CompletedDailyPlan())
  }

  if (closesPlannedRound({ before, after })) {
    yield* closeRound(after.round, currentLearningRound(after))
  }

  return { completedRounds, achievements }
})
