import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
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
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly questionId: WrittenQuestionId
  readonly questionRevisionId: QuestionRevisionId
  readonly examAt: DateTime.Utc
  readonly answeredAt: DateTime.Utc
}

export const advanceStudyProgress = Effect.fn('WrittenStudy.StudyProgress.advanceStudyProgress')(
  function* ({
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
    const dailyPlans = yield* DailyPlans
    const completedRounds: Array<CompletedRound> = []
    const achievements: Array<LearningAchievement> = []

    const closeFinishedRound = Effect.fnUntraced(function* (progress: LearningRoundProgress) {
      const closing = roundToClose(progress)

      if (Option.isSome(closing)) {
        completedRounds.push({ part: writtenExamAccess, round: closing.value.round })
        yield* studyProgressRepository.storeRound(userId, pathId, closing.value.next)
      }
    })

    yield* closeFinishedRound(yield* studyMaterialReader.learningRound(userId, pathId))

    const before = yield* studyMaterialReader.learningRound(userId, pathId)
    const part: ExamPart = writtenExamAccess
    const plan = { userId, pathId, part, now: answeredAt }

    yield* dailyPlans.freeze({ ...plan, examAt, progress: before })
    yield* studyProgressRepository.cover(
      userId,
      pathId,
      questionId,
      questionRevisionId,
      before.round,
    )

    const after = yield* studyMaterialReader.learningRound(userId, pathId)

    if (yield* dailyPlans.recordAnswer({ ...plan, coverage: { before, after } })) {
      achievements.push(LearningAchievement.CompletedDailyPlan())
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
        achievements.push(LearningAchievement.CompletedTopic())
      }
    }

    yield* closeFinishedRound(after)

    return { completedRounds, achievements }
  },
)
