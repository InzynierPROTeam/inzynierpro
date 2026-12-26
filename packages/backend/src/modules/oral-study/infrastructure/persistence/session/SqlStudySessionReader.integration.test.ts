import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudySessionReader } from '../../../application/ports/StudySessionReader.js'
import { learnerOn, studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlStudySessionReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('reads a session, its questions and its results', () =>
      Effect.gen(function* () {
        const { learner, categoryId, pathId } = yield* studyLearner(2)
        const studySessionReader = yield* StudySessionReader
        const userId = learner.userId
        const { id } = yield* learner.start(categoryId)
        const key = { userId, pathId, sessionId: id }
        const inCategory = Option.some(categoryId)

        yield* learner.assess(id, 1, 'hard')

        const open = Option.getOrThrow(yield* studySessionReader.find(key))

        expect(open).toMatchObject({ questionCount: 2, answeredCount: 1, currentPosition: 2 })
        expect(
          yield* studySessionReader.unfinished(userId, pathId, regularStudySession, inCategory),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.latestUnfinished(userId, pathId, regularStudySession),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.latest(userId, pathId, regularStudySession, Option.none()),
        ).toEqual(Option.some(open))
        expect(
          yield* studySessionReader.question(key, SessionQuestionPosition.make(1), Option.none()),
        ).toMatchObject(
          Option.some({
            position: 1,
            isFavorite: false,
            selfAssessment: Option.some({ value: 'hard' }),
          }),
        )

        yield* learner.end(id)

        expect(yield* studySessionReader.resultCounts(id)).toEqual({ hard: 1, medium: 0, easy: 0 })

        const first = yield* studySessionReader.results(key, { limit: PageLimit.make(1) })

        const rest = yield* studySessionReader.results(key, {
          limit: PageLimit.make(1),
          cursor: first.meta.nextCursor,
        })

        expect([...first.data, ...rest.data]).toMatchObject([
          { position: 1, selfAssessment: Option.some('hard') },
          { position: 2, selfAssessment: Option.none(), isWithdrawn: false },
        ])
        expect(rest.meta.hasMore).toBe(false)
      }),
    )

    it.effect('shows nothing of a session to another learner', () =>
      Effect.gen(function* () {
        const { learner, categoryId, pathId } = yield* studyLearner(1)
        const studySessionReader = yield* StudySessionReader
        const { id } = yield* learner.start(categoryId)
        const other = yield* learnerOn(pathId)
        const key = { userId: other.userId, pathId, sessionId: id }

        expect(yield* studySessionReader.find(key)).toEqual(Option.none())
        expect(
          yield* studySessionReader.question(key, SessionQuestionPosition.make(1), Option.none()),
        ).toEqual(Option.none())
        expect((yield* studySessionReader.results(key, {})).data).toEqual([])
      }),
    )
  })
})
