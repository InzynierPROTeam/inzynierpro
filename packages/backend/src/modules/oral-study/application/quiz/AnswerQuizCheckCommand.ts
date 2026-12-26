import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralKnowledgeCheckOptionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import type { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { AnswerFact, LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  QuizCheckAlreadyAnswered,
  QuizCheckWithdrawn,
  QuizSelectionNotAllowed,
} from '../../domain/quiz/SessionQuizErrors.js'
import * as SessionQuizPolicy from '../../domain/quiz/SessionQuizPolicy.js'
import { replayReviewState } from '../OralEvidence.js'
import { QuizCheckNotFound } from '../OralStudyErrors.js'
import { AnswerStatisticsRepository } from '../ports/AnswerStatisticsRepository.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { SessionQuizRepository } from '../ports/SessionQuizRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly sessionId: OralStudySessionId
  readonly position: OralQuizCheckPosition
  readonly optionIds: ReadonlyArray<OralKnowledgeCheckOptionId>
}

export const execute = Effect.fn('OralStudy.AnswerQuizCheckCommand.execute')(function* ({
  userId,
  pathId,
  sessionId,
  position,
  optionIds,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const sessionQuizRepository = yield* SessionQuizRepository
  const sessionQuizReader = yield* SessionQuizReader
  const answerStatisticsRepository = yield* AnswerStatisticsRepository
  const learningRewards = yield* LearningRewards
  const preparationAccess = yield* PreparationAccess

  const key = { userId, pathId, sessionId }

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal } = yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
      const found = yield* sessionQuizReader.check(key, position)

      if (Option.isNone(found)) {
        return yield* new QuizCheckNotFound()
      }

      const check = found.value

      const readBack = Effect.fnUntraced(function* (awarded: {
        readonly awardedXp: LearningXp
        readonly rewards: typeof noRewards
      }) {
        const answered = yield* Effect.fromOption(yield* sessionQuizReader.check(key, position))
        const quiz = yield* Effect.fromOption(yield* sessionQuizReader.quiz(key))

        return { ...awarded, check: answered, quiz }
      })

      if (Option.isSome(check.answer)) {
        const stored = check.answer.value.selectedOptionIds

        if (
          stored.length !== optionIds.length ||
          !optionIds.every(optionId => stored.includes(optionId))
        ) {
          return yield* new QuizCheckAlreadyAnswered()
        }

        return yield* readBack({ awardedXp: LearningXp.make(0), rewards: noRewards })
      }

      if (check.isWithdrawn) {
        return yield* new QuizCheckWithdrawn()
      }

      if (!SessionQuizPolicy.isAllowedSelection(check.format, check.options, optionIds)) {
        return yield* new QuizSelectionNotAllowed()
      }

      const isCorrect = SessionQuizPolicy.isCorrectSelection(check.options, optionIds)
      const answeredAt = yield* DateTime.now
      const quiz = yield* Effect.fromOption(yield* sessionQuizReader.quiz(key))

      const achievements = SessionQuizPolicy.completionAchievements({
        answerableCount: quiz.answerableCount,
        answeredCount: quiz.answeredCount + 1,
        hasIncorrectAnswer:
          !isCorrect || (yield* sessionQuizReader.hasIncorrectAnswer(check.quizId)),
      })

      const { earnedXp, rewards } = yield* learningRewards.record({
        userId,
        pathId,
        examSessionId: goal.examSessionId,
        occurredAt: answeredAt,
        answers: [AnswerFact.QuizCheck({ quizId: check.quizId, position, isCorrect, answeredAt })],
        completedRounds: [],
        finishedExam: Option.none(),
        achievements,
      })

      yield* sessionQuizRepository.recordAnswer(check.quizId, position, {
        selectedOptionIds: optionIds,
        isCorrect,
        answeredAt,
      })

      yield* replayReviewState(userId, pathId, check.questionId, check.oralRevisionId)

      yield* answerStatisticsRepository.recordCheck({
        knowledgeCheckRevisionId: check.knowledgeCheckRevisionId,
        isCorrect,
        studyDay: studyDayOf(answeredAt).start,
      })

      return yield* readBack({ awardedXp: earnedXp, rewards })
    }),
  )
}, InfrastructureError.wrap('AnswerQuizCheckCommand'))
