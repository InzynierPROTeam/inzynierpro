import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Option } from 'effect'
import { Effect, Layer } from 'effect'

import { CandidateEditingService } from './CandidateEditingService.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')

it.effect('returns expired claims before reading the record', () => {
  let expired = false

  return Effect.gen(function* () {
    const candidateEditingService = yield* CandidateEditingService
    expect(yield* candidateEditingService.find(actorId)).toEqual(Option.none())
  }).pipe(
    Effect.provide(
      CandidateEditingService.layer.pipe(
        Layer.provide(
          Layer.merge(
            Layer.mock(CandidateReader)({
              find: () => (expired ? Effect.succeedNone : Effect.die('stale claim')),
            }),
            Layer.mock(CandidateRepository)({
              expire: () =>
                Effect.sync(() => {
                  expired = true
                }),
            }),
          ),
        ),
      ),
    ),
  )
})
