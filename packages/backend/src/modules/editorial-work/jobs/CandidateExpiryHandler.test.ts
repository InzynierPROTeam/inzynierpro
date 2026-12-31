import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateEditingService } from '../application/CandidateEditingService.js'
import * as CandidateExpiryHandler from './CandidateExpiryHandler.js'

it.effect('releases expired claims', () => {
  const journal = makeJournal()

  return Effect.gen(function* () {
    yield* CandidateExpiryHandler.handle()
    expect(journal.entries).toEqual(['begin', 'expire', 'commit'])
  }).pipe(
    Effect.provide(
      Layer.merge(
        journal.transaction,
        Layer.mock(CandidateEditingService)({ expire: journal.note('expire') }),
      ),
    ),
  )
})
