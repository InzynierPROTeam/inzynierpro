import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  type BadgeCode,
  firstCompletedTopicBadge,
  firstDailyPlanBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, Effect, Option } from 'effect'
import { LearningAchievement } from '~backend/modules/learning-xp/public.js'
import {
  closesPlannedRound,
  currentLearningRound,
  DailyPlans,
  type LearningRoundNumber,
} from '~backend/modules/learning/public.js'
import { completedRoundBridgeOf, StreakActivityService } from '~backend/modules/streak/public.js'

import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudyProgressRepository } from './ports/StudyProgressRepository.js'

type RegularAnswer = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly questionId: WrittenQuestionId
  readonly questionRevisionId: QuestionRevisionId
  readonly examAt: DateTime.Utc
  readonly answeredAt: DateTime.Utc
}

export const advanceStudyProgress = Effect.fn('StudyProgress.advanceStudyProgress')(function* ({
  userId,
  pathId,
  documentId,
  questionId,
  questionRevisionId,
  examAt,
  answeredAt,
}: RegularAnswer) {
  const studyMaterialReader = yield* StudyMaterialReader
  const studyProgressRepository = yield* StudyProgressRepository
  const streakActivityService = yield* StreakActivityService
  const dailyPlans = yield* DailyPlans
  const achievements: Array<LearningAchievement> = []
  const badges: Array<BadgeCode> = []

  const closeRound = Effect.fnUntraced(function* (
    round: LearningRoundNumber,
    next: LearningRoundNumber,
  ) {
    yield* streakActivityService.grantStreakBridges(
      userId,
      completedRoundBridgeOf(pathId, writtenExamAccess, round, answeredAt),
    )
    achievements.push(LearningAchievement.CompletedRound({ part: writtenExamAccess, round }))
    yield* studyProgressRepository.storeRound(userId, pathId, next)
  })

  const stored = yield* studyMaterialReader.learningRound(userId, pathId)

  if (currentLearningRound(stored) !== stored.round) {
    yield* closeRound(stored.round, currentLearningRound(stored))
  }

  const before = yield* studyMaterialReader.learningRound(userId, pathId)
  const part: ExamPart = writtenExamAccess
  const plan = { userId, pathId, part, now: answeredAt }

  yield* dailyPlans.freeze({ ...plan, examAt, progress: before })
  yield* studyProgressRepository.cover(userId, pathId, questionId, questionRevisionId, before.round)

  const after = yield* studyMaterialReader.learningRound(userId, pathId)

  if (yield* dailyPlans.recordAnswer({ ...plan, coverage: { before, after } })) {
    badges.push(firstDailyPlanBadge)
  }

  if (Option.isSome(documentId)) {
    const document = yield* studyMaterialReader.document(
      userId,
      pathId,
      before.round,
      documentId.value,
    )

    if (
      Option.exists(
        document,
        ({ availableQuestionCount, completedQuestionCount }) =>
          availableQuestionCount > 0 && availableQuestionCount === completedQuestionCount,
      )
    ) {
      badges.push(firstCompletedTopicBadge)
    }
  }

  if (closesPlannedRound({ before, after })) {
    yield* closeRound(after.round, currentLearningRound(after))
  }

  return { achievements, badges }
})
