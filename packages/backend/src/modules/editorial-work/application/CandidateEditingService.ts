import type { Uuid } from '@inzpro/domain/common/id'
import {
  candidateDecisionSources,
  claimedCandidate,
  newCandidate,
} from '@inzpro/domain/modules/candidates/candidate'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer, Schema } from 'effect'

import type { ClaimFilters } from '../domain/ClaimFilters.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository, type Decision } from './ports/CandidateRepository.js'

export class RefusedDecision extends Schema.TaggedError<
  RefusedDecision,
  { readonly brand: unique symbol }
>()('RefusedDecision', {}) {}

type Repository = CandidateRepository['Service']

type Reader = CandidateReader['Service']

export class CandidateEditingService extends Context.Service<
  CandidateEditingService,
  {
    readonly expire: ReturnType<Repository['expire']>
    readonly claim: (
      actorId: UserId,
      filters: typeof ClaimFilters.Type,
    ) => ReturnType<Repository['claim']>
    readonly decide: (
      actorId: UserId,
      id: Uuid,
      input: Decision,
      requireClaim: boolean,
    ) => Effect.Effect<boolean, Effect.Error<ReturnType<Repository['decide']>> | RefusedDecision>
    readonly find: (id: Uuid) => ReturnType<Reader['find']>
    readonly matches: (id: Uuid) => ReturnType<Reader['matches']>
  }
>()('backend/editorial-work/CandidateEditingService') {
  static readonly layer = Layer.effect(
    CandidateEditingService,
    Effect.gen(function* () {
      const candidateRepository = yield* CandidateRepository
      const candidateReader = yield* CandidateReader

      const expire = candidateRepository.expire(newCandidate)

      return CandidateEditingService.of({
        expire,
        claim: Effect.fn('EditorialWork.CandidateEditingService.claim')(
          function* (actorId, filters) {
            yield* expire

            return yield* candidateRepository.claim(actorId, filters, claimedCandidate)
          },
        ),
        decide: Effect.fn('EditorialWork.CandidateEditingService.decide')(
          function* (actorId, id, input, requireClaim) {
            const changed = yield* candidateRepository.decide(
              id,
              input.status,
              requireClaim ? [claimedCandidate] : candidateDecisionSources(input.status),
              requireClaim ? actorId : undefined,
              input.target,
            )

            if (!changed) {
              return yield* new RefusedDecision()
            }

            yield* candidateRepository.record(actorId, id, input)

            return true
          },
        ),
        find: Effect.fn('EditorialWork.CandidateEditingService.find')(id =>
          candidateReader.find(id),
        ),
        matches: Effect.fn('EditorialWork.CandidateEditingService.matches')(id =>
          candidateReader.matches(id),
        ),
      })
    }),
  )
}
