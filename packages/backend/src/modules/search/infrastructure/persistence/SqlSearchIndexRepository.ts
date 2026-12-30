import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SearchIndexRepository } from '../../application/ports/SearchIndexRepository.js'
import { entireIndex } from '../../domain/IndexTarget.js'
import { makeSearchIndexStatements } from './SearchIndexStatements.js'

export const layer = Layer.effect(
  SearchIndexRepository,
  Effect.gen(function* () {
    const statements = makeSearchIndexStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('SearchIndexRepository')

    return SearchIndexRepository.of({
      refresh: Effect.fn('Search.SqlSearchIndexRepository.refresh')(function* (input) {
        if (input === entireIndex) {
          yield* statements.rebuild()
        } else {
          yield* statements.refresh(input)
        }
      }, wrap),
    })
  }),
)
