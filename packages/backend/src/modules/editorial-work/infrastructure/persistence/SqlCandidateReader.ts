import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateReader } from '../../application/ports/CandidateReader.js'
import { makeCandidateReadStatements } from './CandidateReadStatements.js'

const wrap = InfrastructureError.wrap('CandidateReader')

export const layer = Layer.effect(
  CandidateReader,
  Effect.gen(function* () {
    const statements = makeCandidateReadStatements(yield* SqlClient.SqlClient)

    return CandidateReader.of({
      batches: Effect.fn('EditorialWork.SqlCandidateReader.batches')(function* (page) {
        return yield* statements.paginateBatches(undefined, page)
      }, wrap),
      list: Effect.fn('EditorialWork.SqlCandidateReader.list')(function* (query) {
        return yield* statements.paginateCandidates(query, query)
      }, wrap),
      history: Effect.fn('EditorialWork.SqlCandidateReader.history')(function* (id, page) {
        return yield* statements.paginateHistory(id, page)
      }, wrap),
      find: Effect.fn('EditorialWork.SqlCandidateReader.find')(function* (id) {
        const row = yield* statements.find(id)

        if (Option.isNone(row)) {
          return Option.none()
        }

        const extras = yield* Effect.all(
          {
            links: statements.links(id),
            images: statements.images(id),
          },
          { concurrency: 'unbounded' },
        )

        return Option.some({ ...row.value, ...extras })
      }, wrap),
    })
  }),
)
