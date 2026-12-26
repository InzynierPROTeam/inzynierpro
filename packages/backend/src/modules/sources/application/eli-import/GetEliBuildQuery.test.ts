import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { eliBuild } from '../../testing/EliSamples.js'
import { buildId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import * as GetEliBuildQuery from './GetEliBuildQuery.js'

describe('GetEliBuildQuery', () => {
  it.effect.each([
    { situation: 'a stored one', refused: false, stored: true, result: 'found' },
    { situation: 'a missing one', refused: false, stored: false, result: 'EliBuildNotFound' },
    { situation: 'a stranger', refused: true, stored: true, result: 'StaffPermissionMissing' },
  ])('answers for $situation', ({ refused, stored, result }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* GetEliBuildQuery.execute({
        actorId: SourceUploadStubs.manager,
        buildId,
      }).pipe(
        Effect.as('found'),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(found).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal, { refusedAtOnce: refused }),
          Layer.mock(EliBuildReader, {
            find: () => Effect.succeed(stored ? Option.some(eliBuild()) : Option.none()),
          }),
          Layer.mock(EliBuildBacklogReader, { isQueued: () => Effect.succeed(true) }),
        ),
      ),
    )
  })
})
