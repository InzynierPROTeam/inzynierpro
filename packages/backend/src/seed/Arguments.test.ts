import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import { readSeedArguments } from './Arguments.js'

describe('seed arguments', () => {
  it.effect.each([
    ['--admin', 'not-an-email'],
    ['--owner', 'anna@example.com'],
  ])('rejects %s %s with the usage', args =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(readSeedArguments(args))

      expect(failure.message).toContain('Usage: db:seed')
    }),
  )

  it.effect('ignores the separator a package manager passes on', () =>
    Effect.gen(function* () {
      expect(yield* readSeedArguments(['--', '--reset', '--demo', ' anna@example.com '])).toEqual({
        reset: true,
        demo: 'anna@example.com',
      })
    }),
  )
})
