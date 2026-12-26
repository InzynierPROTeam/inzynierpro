import { describe, expect, it } from '@effect/vitest'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionQuestionQuery from './GetSessionQuestionQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionQuestionQuery', () => {
  const input = {
    userId,
    pathId,
    sessionId: StudyFixtures.sessionId,
    position: SessionQuestionPosition.make(2),
  }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudySessionReader)({
      question: (key, position) =>
        Effect.sync(() => {
          asked.push({ ...key, position })

          return Option.none()
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetSessionQuestionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(Option.none())
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetSessionQuestionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
