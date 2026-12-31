import { expect } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import { CandidateRepository } from '../../application/ports/CandidateRepository.js'
import * as SqlCandidateReader from './SqlCandidateReader.js'
import * as SqlCandidateRepository from './SqlCandidateRepository.js'

integration('SqlCandidateReader', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlCandidateReader.layer, SqlCandidateRepository.layer)))(
    it => {
      it.effect('searches batches and resolves a selection outside the first page', () =>
        Effect.gen(function* () {
          const candidateReader = yield* CandidateReader
          yield* (yield* CandidateRepository).submit({
            origin: 'manual',
            label: 'Druga partia',
            candidates: [{ kind: 'oral', question: 'Pytanie?', metadata: {} }],
          })

          const second = yield* candidateReader.batches({
            limit: PageLimit.make(1),
            page: PageNumber.make(2),
          })

          const batch = Option.getOrThrow(Option.fromUndefinedOr(second.data[0]))
          const selected = yield* candidateReader.batches({ id: batch.id })
          expect(selected.data).toEqual([batch])
          const matches = yield* candidateReader.batches({ search: ' POCHYL ' })
          expect(matches.meta.total).toBe(1)
          expect(matches.data[0]?.label).toBe('Schody i pochylnie')
        }),
      )

      it.effect('preserves private evidence on the seeded batch', () =>
        Effect.gen(function* () {
          const candidateReader = yield* CandidateReader
          const batches = yield* candidateReader.batches({ search: 'Schody i pochylnie' })
          const batch = batches.data.find(entry => entry.label === 'Schody i pochylnie')
          expect(batch?.count).toBe(6)
          const rows = yield* candidateReader.list({ batchId: batch?.id, status: 'claimed' })
          const first = Option.getOrThrow(Option.fromUndefinedOr(rows.data[0]))
          const record = Option.getOrThrow(yield* candidateReader.find(first.id))
          expect(record.images).toHaveLength(1)
        }),
      )
    },
  )
})
