import { describe, expect, it } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer, Option } from 'effect'
import { EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import { EliImportLoading, EliImportStoring } from '~backend/modules/sources/public.js'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EliBuildHandler from './EliBuildHandler.js'

const id = EliBuildId.make('0190a000-0000-7000-8000-000000000001')

describe('EliBuildHandler', () => {
  it.effect('skips a build that is no longer waiting, so a redelivery changes nothing', () => {
    const { entries, note, transaction } = makeJournal()

    const layer = Layer.mergeAll(
      transaction,
      Layer.mock(EliImportLoading)({ load: () => note('load').pipe(Effect.as(Option.none())) }),
      Layer.mock(EliImportStoring)({}),
      Layer.mock(EditionReviewWork)({}),
    )

    return Effect.gen(function* () {
      expect(yield* EliBuildHandler.handle({ id })).toBe(jobSkipped)
      expect(entries).toEqual(['load'])
    }).pipe(Effect.provide(layer))
  })
})
