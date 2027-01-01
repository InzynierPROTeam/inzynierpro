import { expect, it } from '@effect/vitest'
import { claimedCandidate } from '@inzpro/domain/modules/candidates/candidate'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { CandidateEditingService } from './CandidateEditingService.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

it.effect('returns expired claims before claiming new ones', () => {
  const steps: Array<string> = []

  const step = <A>(name: string, result: A) =>
    Effect.sync(() => {
      steps.push(name)

      return result
    })

  return Effect.gen(function* () {
    const candidateEditingService = yield* CandidateEditingService
    yield* candidateEditingService.claim(actorId, { limit: 5 })

    expect(steps).toEqual(['expire', claimedCandidate])
  }).pipe(
    Effect.provide(
      CandidateEditingService.layer.pipe(
        Layer.provide(
          Layer.merge(
            Layer.mock(CandidateReader)({}),
            Layer.mock(CandidateRepository)({
              expire: () => step('expire', undefined),
              claim: (_, __, status) => step(status, []),
            }),
          ),
        ),
      ),
    ),
  )
})
