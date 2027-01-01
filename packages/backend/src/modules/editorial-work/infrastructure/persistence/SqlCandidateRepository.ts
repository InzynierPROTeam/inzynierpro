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
      convert: Effect.fn('EditorialWork.SqlCandidateRepository.convert')(function* (
        actorId,
        ids,
        kind,
        revisionId,
        converted,
        note,
      ) {
        const links = yield* statements.lockConversion({
          converted,
          draft: 'draft',
          actorId,
          ids,
          kind,
          revisionId,
        })

        for (const { candidateId } of links) {
          yield* statements.event({
            candidateId,
            actorId: Option.some(actorId),
            status: converted,
            reason: Option.none(),
            note: Option.fromUndefinedOr(note),
          })
        }

        return links.length === ids.length
      }, wrap),
      reopen: Effect.fn('EditorialWork.SqlCandidateRepository.reopen')(function* (
        actorId,
        removedIds,
        { from: [converted, duplicate], to, note },
      ) {
        const reopened = yield* statements.reopen({ removedIds, converted, duplicate, to })

        for (const { candidateId } of reopened) {
          yield* statements.event({
            candidateId,
            actorId: Option.some(actorId),
            status: to,
            reason: Option.none(),
            note: Option.some(note),
          })
        }
      }, wrap),
      recommendations: Effect.fn('EditorialWork.SqlCandidateRepository.recommendations')(function* (
        ids,
        kind,
        scopeId,
      ) {
        return (yield* statements.recommendations({ ids, kind, scopeId })).map(row => row.id)
      }, wrap),
      expire: Effect.fn('EditorialWork.SqlCandidateRepository.expire')(function* (status) {
        for (const { id } of yield* statements.expire(status)) {
          yield* statements.event({
            candidateId: id,
            actorId: Option.none(),
            status,
            reason: Option.none(),
            note: Option.none(),
          })
        }
      }, wrap),
      claim: Effect.fn('EditorialWork.SqlCandidateRepository.claim')(function* (
        actorId,
        filters,
        claimedStatus,
      ) {
        const claims = yield* statements.lockClaim({
          actorId,
          claimedStatus,
          lifetime: 2,
          ...filters,
        })

        for (const { id } of claims) {
          yield* statements.event({
            candidateId: id,
            actorId: Option.some(actorId),
            status: claimedStatus,
            reason: Option.none(),
            note: Option.none(),
          })
        }

        return claims
      }, wrap),
      saveProposal: Effect.fn('EditorialWork.SqlCandidateRepository.saveProposal')((id, proposal) =>
        statements.saveProposal({ id, proposal }).pipe(wrap),
      ),
      lockReview: Effect.fn('EditorialWork.SqlCandidateRepository.lockReview')(id =>
        statements.lockReview(id).pipe(wrap),
      ),
      approve: Effect.fn('EditorialWork.SqlCandidateRepository.approve')(
        (sourceId, actorId, mappings) =>
          statements.approve({ sourceId, mappings, approvedBy: Option.some(actorId) }).pipe(wrap),
      ),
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

        return { batchId, candidates }
      }, wrap),
      decide: Effect.fn('EditorialWork.SqlCandidateRepository.decide')(function* (
        id,
        status,
        sources,
        claimant,
        target,
      ) {
        const changed = yield* statements.decide({ id, status, sources, claimant, target })

        if (Option.isNone(changed)) {
          return false
        }

        if (target) {
          yield* statements.link({ candidateId: id, ...target })
        }

        return true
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
