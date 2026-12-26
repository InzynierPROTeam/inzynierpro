import { describe, expect, it } from '@effect/vitest'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetLatestSessionQuery from './GetLatestSessionQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetLatestSessionQuery', () => {
  const input = { userId, pathId, documentId: Option.some(StudyFixtures.documentId) }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudySessionReader)({
      latest: (learner, path, kind, documentId) =>
        Effect.sync(() => {
          asked.push({ userId: learner, pathId: path, kind, documentId })

          return Option.none()
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetLatestSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(Option.none())
      expect(asked).toEqual([{ ...input, kind: regularStudySession }])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetLatestSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
