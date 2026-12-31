import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateEditingService } from './CandidateEditingService.js'
import * as ExpireCandidatesCommand from './ExpireCandidatesCommand.js'

it.effect('returns expired claims and records them in one transaction', () => {
  const journal = makeJournal()

  return Effect.gen(function* () {
    yield* ExpireCandidatesCommand.execute()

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
