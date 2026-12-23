import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  favoritesStudySession,
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { StudySessionReader } from '../../application/ports/StudySessionReader.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { learnerOn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlStudySessionReader', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('reads a session, its questions and its results', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(2)
        const studySessionReader = yield* StudySessionReader
        const userId = learner.userId
        const { id } = yield* learner.start(documentId)
        const key = { userId, pathId, sessionId: id }
        const inDocument = Option.some(documentId)

        yield* learner.answer(id, 1)

        const open = yield* studySessionReader.stored(id)

        expect(open).toMatchObject({ questionCount: 2, answeredCount: 1, currentPosition: 2 })
        expect(yield* studySessionReader.find(key)).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.unfinished(userId, pathId, regularStudySession, inDocument),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.latestUnfinished(userId, pathId, regularStudySession),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.latest(userId, pathId, regularStudySession, Option.none()),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.latest(userId, pathId, favoritesStudySession, inDocument),
        ).toEqual(Option.none())

        expect(
          yield* studySessionReader.question(key, SessionQuestionPosition.make(1)),
        ).toMatchObject(
          Option.some({ position: 1, isFavorite: false, answer: Option.some({ isCorrect: true }) }),
        )
        expect(yield* studySessionReader.question(key, SessionQuestionPosition.make(3))).toEqual(
          Option.none(),
        )

        yield* learner.end(id)

        expect(yield* studySessionReader.resultCounts(id)).toEqual({
          correct: 1,
          incorrect: 0,
          assisted: 0,
        })

        const first = yield* studySessionReader.results(key, { limit: PageLimit.make(1) })

        const rest = yield* studySessionReader.results(key, {
          limit: PageLimit.make(1),
          cursor: first.meta.nextCursor,
        })

        expect([...first.data, ...rest.data]).toMatchObject([
          { position: 1, answer: Option.some({ isCorrect: true, isAssisted: false }) },
          { position: 2, answer: Option.none(), isWithdrawn: false },
        ])
        expect(rest.meta.hasMore).toBe(false)
      }),
    )

    it.effect('shows nothing of a session to another learner', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const studySessionReader = yield* StudySessionReader
        const { id } = yield* learner.start(documentId)
        const other = yield* learnerOn(pathId)
        const key = { userId: other.userId, pathId, sessionId: id }

        expect(yield* studySessionReader.find(key)).toEqual(Option.none())
        expect(yield* studySessionReader.question(key, SessionQuestionPosition.make(1))).toEqual(
          Option.none(),
        )
        expect((yield* studySessionReader.results(key, {})).data).toEqual([])
      }),
    )
  })
})
