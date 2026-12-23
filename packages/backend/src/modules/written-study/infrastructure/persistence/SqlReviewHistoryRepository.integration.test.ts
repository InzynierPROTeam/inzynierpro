import { expect } from '@effect/vitest'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Option } from 'effect'
import { publishExamRevision } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { reviewCardOf } from '~backend/testing/WrittenStudyStatements.js'

import { ReviewHistoryRepository } from '../../application/ports/ReviewHistoryRepository.js'
import { StudySessionRepository } from '../../application/ports/StudySessionRepository.js'
import { type AnswerEvidence, EvidenceSource } from '../../domain/AnswerEvidence.js'
import * as WrittenReviewPolicy from '../../domain/WrittenReviewPolicy.js'
import { SessionEvent } from '../../domain/WrittenStudySessionEvent.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlReviewHistoryRepository', shared => {
  shared.layer(adaptersRuntime)(it => {
    const answeredSheet = Effect.gen(function* () {
      const { learner, documentId, pathId } = yield* studyLearner(1)
      const reviewHistoryRepository = yield* ReviewHistoryRepository
      const session = yield* learner.start(documentId)
      const found = (yield* learner.question(session.id, 1))!

      const answerId = found.answers[0]!.id

      yield* StudySessionRepository.use(sessions =>
        sessions.save(session.id, [
          SessionEvent.QuestionAnswered({
            position: found.position,
            questionId: found.questionId,
            questionRevisionId: found.questionRevisionId,
            answer: { answerId, isCorrect: false, isAssisted: false },
            assistance: WrittenReviewPolicy.noAssistance,
            continueAt: found.position,
            answeredAt: daysIn(0),
          }),
        ]),
      )

      const evidence: AnswerEvidence = {
        questionId: found.questionId,
        questionRevisionId: found.questionRevisionId,
        answerId,
        isCorrect: false,
        mode: studyMode,
        assistance: WrittenReviewPolicy.noAssistance,
        answeredAt: daysIn(0),
        source: EvidenceSource.StudySessionAnswer({
          sessionId: session.id,
          position: found.position,
        }),
      }

      const card = {
        dueAt: daysIn(1),
        lastReviewAt: Option.some(daysIn(0)),
        stability: 1,
        stabilityFast: 1,
        difficulty: 5,
        state: 1,
        scheduleStatus: 'learning',
        reps: 1,
        lapses: 0,
        scheduledDays: 1,
        learningStep: 0,
      } as const

      return { learner, pathId, reviewHistoryRepository, evidence, card }
    })

    it.effect('keeps every answer and the review state they project', () =>
      Effect.gen(function* () {
        const { learner, pathId, reviewHistoryRepository, evidence, card } = yield* answeredSheet
        const userId = learner.userId
        const { questionId, questionRevisionId } = evidence

        const eventIds = yield* reviewHistoryRepository.addEvents(
          { userId, qualificationPathId: pathId, goalVersion: UserExamGoalVersion.make(1) },
          [evidence],
        )

        expect(yield* reviewHistoryRepository.events(userId, pathId, [questionId])).toEqual([
          {
            id: eventIds.get(questionId),
            questionId,
            substantiveRevisionId: questionRevisionId,
            answeredAt: daysIn(0),
            isCorrect: false,
            assistance: WrittenReviewPolicy.noAssistance,
          },
        ])

        const state = {
          userId,
          qualificationPathId: pathId,
          questionId,
          substantiveRevisionId: questionRevisionId,
          learningEventId: eventIds.get(questionId)!,
          rulesVersion: WrittenReviewPolicy.writtenReviewRulesVersion,
          card,
        }

        yield* reviewHistoryRepository.storeStates([state])
        yield* reviewHistoryRepository.storeStates([{ ...state, card: { ...card, reps: 2 } }])

        expect(yield* reviewCardOf(userId, pathId, questionId)).toEqual(
          Option.some({ ...card, reps: 2 }),
        )

        yield* reviewHistoryRepository.deletePath(userId, pathId)

        expect(yield* reviewHistoryRepository.events(userId, pathId, [questionId])).toEqual([])
        expect(yield* reviewCardOf(userId, pathId, questionId)).toEqual(Option.none())
      }),
    )

    it.effect('tells an answered wording from the one asked now', () =>
      Effect.gen(function* () {
        const { reviewHistoryRepository, evidence } = yield* answeredSheet
        const { questionId, questionRevisionId } = evidence
        const revision = yield* publishExamRevision(questionId, 'substantive')

        expect(yield* reviewHistoryRepository.contents([questionRevisionId])).toEqual([
          {
            questionRevisionId,
            substantiveRevisionId: questionRevisionId,
            currentSubstantiveRevisionId: revision.revisionId,
          },
        ])
      }),
    )
  })
})
