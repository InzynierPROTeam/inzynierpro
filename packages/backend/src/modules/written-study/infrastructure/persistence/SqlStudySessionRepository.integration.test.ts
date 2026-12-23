import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  noteAssistanceKind,
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../../application/ports/StudyMaterialReader.js'
import { StudySessionRepository } from '../../application/ports/StudySessionRepository.js'
import * as WrittenReviewPolicy from '../../domain/WrittenReviewPolicy.js'
import { SessionEvent } from '../../domain/WrittenStudySessionEvent.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlStudySessionRepository', shared => {
  shared.layer(adaptersRuntime)(it => {
    const created = Effect.gen(function* () {
      const { learner, documentId, pathId } = yield* studyLearner(2)
      const studyMaterialReader = yield* StudyMaterialReader
      const studySessionRepository = yield* StudySessionRepository
      const userId = learner.userId

      const questions = yield* studyMaterialReader.sessionCandidates(
        userId,
        pathId,
        LearningRoundNumber.make(1),
        documentId,
        'uncovered',
        QuestionCount.make(2),
      )

      const sessionId = yield* studySessionRepository.create({
        userId,
        qualificationPathId: pathId,
        kind: regularStudySession,
        documentId: Option.some(documentId),
        goalVersion: UserExamGoalVersion.make(1),
        questions,
      })

      const unfinished = studySessionRepository.findUnfinished(
        userId,
        pathId,
        regularStudySession,
        Option.some(documentId),
      )

      const stored = Effect.map(
        studySessionRepository.find(
          { userId, pathId, sessionId },
          Option.some(SessionQuestionPosition.make(1)),
        ),
        Option.getOrThrow,
      )

      return {
        userId,
        pathId,
        studySessionRepository,
        questions,
        sessionId,
        unfinished,
        stored,
      }
    })

    it.effect('stores the sheet in the order it was drawn', () =>
      Effect.gen(function* () {
        const { questions, sessionId, unfinished, stored } = yield* created
        const session = yield* stored

        expect(session.questions.map(({ questionId }) => questionId)).toEqual(
          questions.map(({ questionId }) => questionId),
        )
        expect(session.questions[0]!.options.map(({ id }) => id)).toEqual(questions[0]!.answerIds)
        expect(yield* unfinished).toEqual(Option.some({ id: sessionId, currentPosition: 1 }))
      }),
    )

    it.effect('saves opened assistance, the answer and the end', () =>
      Effect.gen(function* () {
        const { studySessionRepository, questions, sessionId, unfinished, stored } = yield* created
        const [first] = questions
        const position = SessionQuestionPosition.make(1)
        const answerId = first!.answerIds[0]!

        yield* studySessionRepository.save(sessionId, [
          SessionEvent.AssistanceOpened({ position, kind: noteAssistanceKind, at: daysIn(0) }),
          SessionEvent.QuestionAnswered({
            position,
            questionId: first!.questionId,
            questionRevisionId: first!.questionRevisionId,
            answer: { answerId, isCorrect: true, isAssisted: true },
            assistance: WrittenReviewPolicy.noteAssistance,
            continueAt: SessionQuestionPosition.make(2),
            answeredAt: daysIn(0),
          }),
        ])

        const answered = yield* stored

        expect(answered.currentPosition).toBe(2)
        expect(answered.questions[0]).toMatchObject({
          explanationOpenedAt: Option.none(),
          answer: Option.some({ answerId, isCorrect: true, isAssisted: true }),
        })

        expect(Option.isSome(answered.questions[0]!.noteOpenedAt)).toBe(true)

        yield* studySessionRepository.save(sessionId, [
          SessionEvent.SessionEnded({ at: daysIn(1) }),
        ])

        expect(Option.isSome((yield* stored).endedAt)).toBe(true)
        expect(yield* unfinished).toEqual(Option.none())
      }),
    )

    it.effect('deletes the sessions of a path', () =>
      Effect.gen(function* () {
        const { userId, pathId, studySessionRepository, sessionId } = yield* created

        yield* studySessionRepository.deletePath(userId, pathId)

        expect(
          yield* studySessionRepository.find({ userId, pathId, sessionId }, Option.none()),
        ).toEqual(Option.none())
      }),
    )
  })
})
