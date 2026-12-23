import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { StudySessionReader } from './ports/StudySessionReader.js'
import * as StoredStudySession from './StoredStudySession.js'

const { pathId, userId } = ApplicationFixtures

describe('StoredStudySession', () => {
  const key = { userId, pathId, sessionId: StudyFixtures.sessionId }

  const reading = (found: Option.Option<ReturnType<typeof ApplicationFixtures.storedSession>>) =>
    Layer.mock(StudySessionReader)({ find: () => Effect.succeed(found) })

  it.effect('answers with the session just written', () =>
    Effect.gen(function* () {
      const session = ApplicationFixtures.storedSession()

      expect(
        yield* StoredStudySession.readStoredStudySession(key).pipe(
          Effect.provide(reading(Option.some(session))),
        ),
      ).toEqual(session)
    }),
  )

  it.effect('reports a session that is not there as a storage failure', () =>
    Effect.gen(function* () {
      const failure = yield* StoredStudySession.readStoredStudySession(key).pipe(
        Effect.provide(reading(Option.none())),
        Effect.flip,
      )

      expect(failure._tag).toBe('InfrastructureError')
    }),
  )
})
