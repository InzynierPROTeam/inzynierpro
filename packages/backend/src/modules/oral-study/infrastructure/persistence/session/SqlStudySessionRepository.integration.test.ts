import { expect } from '@effect/vitest'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudySessionRepository } from '../../../application/ports/StudySessionRepository.js'
import { SessionEvent } from '../../../domain/session/OralStudySessionEvent.js'
import { studied, studyLearner, studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlStudySessionRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('stores a session, applies its events and deletes it with the path', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const studySessionRepository = yield* StudySessionRepository
        const userId = learner.userId
        const inCategory = Option.some(categoryId)

        const id = yield* studySessionRepository.create({
          userId,
          qualificationPathId: pathId,
          categoryId: inCategory,
          kind: regularStudySession,
          goalVersion: UserExamGoalVersion.make(1),
          questions: questions.map(question => ({
            questionId: question.id,
            oralRevisionId: question.revisionId,
          })),
        })

        const key = { userId, pathId, sessionId: id }

        const unfinished = studySessionRepository.findUnfinished(
          userId,
          pathId,
          regularStudySession,
          inCategory,
        )

        expect(yield* unfinished).toEqual(Option.some({ id, currentPosition: 1 }))

        const at = yield* DateTime.now

        yield* studySessionRepository.save(id, [
          SessionEvent.QuestionAssessed({
            position: SessionQuestionPosition.make(1),
            questionId: questions[0]!.id,
            oralRevisionId: questions[0]!.revisionId,
            selfAssessment: 'medium',
            continueAt: SessionQuestionPosition.make(2),
            assessedAt: at,
          }),
          SessionEvent.SessionEnded({ at }),
        ])

        const found = Option.getOrThrow(yield* studySessionRepository.find(key))

        expect(found).toMatchObject({
          currentPosition: 2,
          questions: [
            { position: 1, selfAssessment: Option.some('medium') },
            { position: 2, selfAssessment: Option.none() },
          ],
        })
        expect(Option.isSome(found.endedAt)).toBe(true)
        expect(yield* unfinished).toEqual(Option.none())

        yield* studySessionRepository.deletePath(userId, pathId)

        expect(yield* studySessionRepository.find(key)).toEqual(Option.none())
      }),
    )

    it.effect('deletes the sessions of one learner on one path', () =>
      Effect.gen(function* () {
        const { mine, myOtherPath, stranger } = yield* studyNeighbours(1)
        const studySessionRepository = yield* StudySessionRepository
        const keys = []

        for (const neighbour of [mine, myOtherPath, stranger]) {
          keys.push(yield* studied(neighbour))
        }

        yield* studySessionRepository.deletePath(mine.userId, mine.pathId)

        const found = yield* Effect.forEach(keys, studySessionRepository.find)

        expect(found.map(Option.isSome)).toEqual([false, true, true])
      }),
    )
  })
})
