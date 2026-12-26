import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionQuery from './GetSessionQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionQuery', () => {
  const input = { userId, pathId, sessionId: StudyFixtures.sessionId }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudySessionReader)({
      find: key =>
        Effect.sync(() => {
          asked.push(key)

          return Option.some(ApplicationFixtures.storedSession())
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(Option.some(ApplicationFixtures.storedSession()))
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
