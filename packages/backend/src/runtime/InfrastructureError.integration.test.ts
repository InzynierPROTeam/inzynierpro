import { describe, expect, it } from '@effect/vitest'
import { Cause, Data, Effect, Schema } from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { SqlError } from 'effect/sql'

import { InfrastructureError } from './InfrastructureError.js'

class BusinessFailure extends Data.TaggedError('BusinessFailure') {}

const wrapped = <E>(failure: E) =>
  Effect.fail(failure).pipe(InfrastructureError.wrap('TestReader'), Effect.flip)

const storageFailures = [
  [
    'a SQL error',
    new SqlError.SqlError({ reason: new SqlError.UnknownError({ cause: 'connection lost' }) }),
  ],
  ['a missing row', new Cause.NoSuchElementError()],
  ['a failed foreign call', new Cause.UnknownError('unreachable')],
  ['a queue store failure', new PersistedQueue.PersistedQueueError({ message: 'unavailable' })],
] as const

describe('InfrastructureError.wrap', () => {
  for (const [name, failure] of storageFailures) {
    it.effect(`turns ${name} into an infrastructure error with its cause`, () =>
      Effect.gen(function* () {
        const error = yield* wrapped(failure)

        expect(error).toEqual(new InfrastructureError({ service: 'TestReader', cause: failure }))
      }),
    )
  }

  it.effect('turns a row that does not decode into an infrastructure error', () =>
    Effect.gen(function* () {
      const error = yield* Schema.decodeUnknownEffect(Schema.Int)('one').pipe(
        InfrastructureError.wrap('TestReader'),
        Effect.flip,
      )

      expect(error).toBeInstanceOf(InfrastructureError)
    }),
  )

  it.effect('lets a business failure pass', () =>
    Effect.gen(function* () {
      expect(yield* wrapped(new BusinessFailure())).toBeInstanceOf(BusinessFailure)
    }),
  )
})
