import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import type { EliBuild } from '../../domain/EliBuildModel.js'
import { eliBuild, report } from '../../testing/EliSamples.js'
import { editionId } from '../../testing/SourceSamples.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EliBuildProgressReading from './EliBuildProgressReading.js'

const completed = eliBuild({
  editionId: Option.some(editionId),
  report: Option.some(report()),
})

describe('EliBuildProgressReading', () => {
  it.effect.each([
    { situation: 'a stored edition', build: completed, queued: false, status: 'succeeded' },
    { situation: 'a waiting job', build: eliBuild(), queued: true, status: 'queued' },
    { situation: 'no job and no edition', build: eliBuild(), queued: false, status: 'failed' },
  ])('reads $situation', ({ build, queued, status }) =>
    Effect.gen(function* () {
      expect((yield* EliBuildProgressReading.read(build)).status).toBe(status)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(SourceReader, {}),
          Layer.mock(EliBuildBacklogReader, { isQueued: () => Effect.succeed(queued) }),
          Layer.mock(EliBuildReader, { find: () => Effect.succeedSome(build) }),
        ),
      ),
    ),
  )

  it.effect('sees an edition stored between the two reads', () => {
    const stale: EliBuild = eliBuild()

    return Effect.gen(function* () {
      expect((yield* EliBuildProgressReading.read(stale)).status).toBe('succeeded')
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(SourceReader, {}),
          Layer.mock(EliBuildBacklogReader, { isQueued: () => Effect.succeed(false) }),
          Layer.mock(EliBuildReader, { find: () => Effect.succeedSome(completed) }),
        ),
      ),
    )
  })
})
