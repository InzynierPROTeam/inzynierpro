import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { CandidateRepository } from '../../application/ports/CandidateRepository.js'
import { makeCandidateStatements } from './CandidateStatements.js'

const wrap = InfrastructureError.wrap('CandidateRepository')

export const layer = Layer.effect(
  CandidateRepository,
  Effect.gen(function* () {
    const statements = makeCandidateStatements(yield* SqlClient.SqlClient)

    return CandidateRepository.of({
      submit: Effect.fn('EditorialWork.SqlCandidateRepository.submit')(function* (actorId, input) {
        const { id: batchId } = yield* statements.batch({
          origin: input.origin,
          label: input.label,
          description: Option.fromUndefinedOr(input.description),
          catalogue: Option.none(),
        })

        const candidates = yield* Effect.forEach(input.candidates, candidate =>
          Effect.gen(function* () {
            const saved = yield* statements.add({
              ...candidate,
              origin: input.origin,
              batchId,
              externalId: Option.none(),
            })

            yield* statements.event({
              candidateId: saved.id,
              actorId: Option.some(actorId),
              status: saved.status,
              reason: Option.none(),
              note: Option.none(),
            })

            return saved
          }),
        )

        return { batchId, candidates }
      }, wrap),
      decide: Effect.fn('EditorialWork.SqlCandidateRepository.decide')(function* (
        actorId,
        id,
        input,
      ) {
        const saved = yield* statements.decide({ id, status: input.status })

        if (Option.isNone(saved)) {
          return false
        }

        yield* statements.event({
          candidateId: id,
          actorId: Option.some(actorId),
          status: input.status,
          reason: Option.fromUndefinedOr(input.reason),
          note: Option.fromUndefinedOr(input.note),
        })

        return true
      }, wrap),
    })
  }),
)
