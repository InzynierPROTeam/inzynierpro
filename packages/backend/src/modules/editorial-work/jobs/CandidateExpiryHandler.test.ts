import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import { CandidateRepository } from '../application/ports/CandidateRepository.js'
import * as CandidateExpiryHandler from './CandidateExpiryHandler.js'

it.effect('releases expired claims into the new queue', () => {
  const statuses: string[] = []

  return Effect.gen(function* () {
    yield* CandidateExpiryHandler.handle()
    expect(statuses).toEqual(['new'])
  }).pipe(
    Effect.provide(
      Layer.mock(CandidateRepository)({
        expire: status =>
          Effect.sync(() => {
            statuses.push(status)
          }),
      }),
    ),
  )
})
