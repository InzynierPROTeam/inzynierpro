import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { SearchIndex } from '~backend/modules/search/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateRepository } from '../../application/ports/CandidateRepository.js'
import { makeCandidateStatements } from './CandidateStatements.js'

const wrap = InfrastructureError.wrap('CandidateRepository')

export const layer = Layer.effect(
  CandidateRepository,
  Effect.gen(function* () {
    const searchIndex = yield* SearchIndex
    const statements = makeCandidateStatements(yield* SqlClient.SqlClient)

    return CandidateRepository.of({
      submit: Effect.fn('EditorialWork.SqlCandidateRepository.submit')(function* (input) {
        const { id: batchId } = yield* statements.batch({
          origin: input.origin,
          label: input.label,
          description: Option.fromUndefinedOr(input.description),
          catalogue: Option.none(),
        })

        const candidates = yield* Effect.forEach(input.candidates, candidate =>
          statements.add({
            ...candidate,
            origin: input.origin,
            batchId,
            externalId: Option.none(),
          }),
        )

        for (const candidate of candidates) {
          yield* searchIndex.candidate(candidate.id)
        }

        return { batchId, candidates }
      }, wrap),
      decide: Effect.fn('EditorialWork.SqlCandidateRepository.decide')(function* (
        id,
        status,
        sources,
      ) {
        const changed = yield* statements.decide({ id, status, sources })

        if (Option.isSome(changed)) {
          yield* searchIndex.candidate(id)
        }

        return Option.isSome(changed)
      }, wrap),
      record: Effect.fn('EditorialWork.SqlCandidateRepository.record')(function* (
        actorId,
        id,
        input,
      ) {
        yield* statements.event({
          candidateId: id,
          actorId: Option.some(actorId),
          status: input.status,
          reason: Option.fromUndefinedOr(input.reason),
          note: Option.fromUndefinedOr(input.note),
        })
      }, wrap),
    })
  }),
)
