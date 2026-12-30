import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import * as SqlCandidateReader from './SqlCandidateReader.js'

integration('SqlCandidateReader', shared => {
  shared.layer(onTestDatabase(SqlCandidateReader.layer))(it => {
    it.effect('preserves private evidence on the seeded batch', () =>
      Effect.gen(function* () {
        const candidateReader = yield* CandidateReader
        const batches = yield* candidateReader.batches({})
        const batch = batches.data.find(entry => entry.label === 'Schody i pochylnie')
        expect(batch?.count).toBe(6)
        const rows = yield* candidateReader.list({ batchId: batch?.id, status: 'claimed' })
        const first = Option.getOrThrow(Option.fromUndefinedOr(rows.data[0]))
        const record = Option.getOrThrow(yield* candidateReader.find(first.id))
        expect(record.images).toHaveLength(1)
      }),
    )
  })
})
