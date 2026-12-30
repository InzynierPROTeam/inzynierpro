import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { searchIndexProbe } from '~backend/testing/SearchIndexProbeStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SearchIndexRepository } from '../../application/ports/SearchIndexRepository.js'
import * as SqlSearchIndexRepository from './SqlSearchIndexRepository.js'

integration('SqlSearchIndexRepository', shared => {
  shared.layer(onTestDatabase(SqlSearchIndexRepository.layer))(it => {
    it.effect('indexes explicit writes only and rolls the index back with the owner', () =>
      Effect.gen(function* () {
        const searchIndexRepository = yield* SearchIndexRepository
        const transaction = yield* Transaction
        const { find, add } = yield* searchIndexProbe

        const result = yield* transaction
          .run(
            Effect.gen(function* () {
              const { id } = yield* add()
              expect(yield* find()).toHaveLength(0)
              yield* searchIndexRepository.refresh({ target: 'document', id })
              expect(yield* find()).toHaveLength(1)

              return yield* Effect.fail('rollback')
            }),
          )
          .pipe(Effect.flip)

        expect(result).toBe('rollback')
        expect(yield* find()).toHaveLength(0)
      }),
    )
  })
})
