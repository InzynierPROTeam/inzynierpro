import { describe, expect, it } from '@effect/vitest'
import {
  reviewStudySession,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetUnfinishedSessionQuery from './GetUnfinishedSessionQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetUnfinishedSessionQuery', () => {
  const reviewing: StudySessionKind = reviewStudySession
  const input = { userId, pathId, kind: reviewing, documentId: Option.none() }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudySessionReader)({
      unfinished: (learner, path, kind, documentId) =>
        Effect.sync(() => {
          asked.push({ userId: learner, pathId: path, kind, documentId })

          return Option.none()
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetUnfinishedSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(Option.none())
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetUnfinishedSessionQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
