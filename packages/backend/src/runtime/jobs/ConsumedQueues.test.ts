import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import { ConsumedQueues } from './ConsumedQueues.js'

describe('ConsumedQueues', () => {
  it.effect('names each registered queue once', () =>
    Effect.gen(function* () {
      const consumedQueues = yield* ConsumedQueues
      const before = yield* consumedQueues.names

      yield* Effect.forEach(['emails', 'purges', 'emails'], consumedQueues.register)

      expect([...before]).toEqual([])
      expect([...(yield* consumedQueues.names)]).toEqual(['emails', 'purges'])
    }).pipe(Effect.provide(ConsumedQueues.layer)),
  )
})
