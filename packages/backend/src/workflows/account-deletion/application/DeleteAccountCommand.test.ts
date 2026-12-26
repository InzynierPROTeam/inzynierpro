import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { AccountDeletion, AccountSessions } from '~backend/modules/identity/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as DeleteAccountCommand from './DeleteAccountCommand.js'
import { AccountCleanupScheduler } from './ports/AccountCleanupScheduler.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

const unavailable = new InfrastructureError({ service: 'Test', cause: 'unavailable' })

type Failures = {
  readonly revoking?: Effect.Effect<void, InfrastructureError>
  readonly scheduling?: Effect.Effect<void, InfrastructureError>
}

const stubs = ({ revoking = Effect.void, scheduling = Effect.void }: Failures = {}) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    journal.transaction,
    Layer.mock(AccountDeletion)({ request: () => journal.note('mark account') }),
    Layer.mock(AccountSessions)({
      revokeAll: () => journal.note('end sessions').pipe(Effect.andThen(revoking)),
    }),
    Layer.mock(AccountCleanupScheduler)({
      schedule: () => journal.note('schedule cleanup').pipe(Effect.andThen(scheduling)),
    }),
  )

  return { journal, layer }
}

describe('DeleteAccountCommand', () => {
  it.effect('saves the request with its job and ends the sessions before and after', () => {
    const { journal, layer } = stubs()

    return Effect.gen(function* () {
      yield* DeleteAccountCommand.execute(userId)

      expect(journal.entries).toEqual([
        'end sessions',
        'begin',
        'mark account',
        'schedule cleanup',
        'commit',
        'end sessions',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('succeeds when the sessions cannot be ended again after the request is saved', () => {
    let revocations = 0

    const { journal, layer } = stubs({
      revoking: Effect.suspend(() =>
        ++revocations === 1 ? Effect.void : Effect.fail(unavailable),
      ),
    })

    return Effect.gen(function* () {
      yield* DeleteAccountCommand.execute(userId)

      expect(journal.entries).toEqual([
        'end sessions',
        'begin',
        'mark account',
        'schedule cleanup',
        'commit',
        'end sessions',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('saves nothing when the sessions cannot be ended', () => {
    const { journal, layer } = stubs({ revoking: Effect.fail(unavailable) })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(DeleteAccountCommand.execute(userId))).toBe(unavailable)
      expect(journal.entries).toEqual(['end sessions'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('rolls the request back when the cleanup cannot be scheduled', () => {
    const { journal, layer } = stubs({ scheduling: Effect.fail(unavailable) })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(DeleteAccountCommand.execute(userId))).toBe(unavailable)
      expect(journal.entries).toEqual([
        'end sessions',
        'begin',
        'mark account',
        'schedule cleanup',
        'rollback',
      ])
    }).pipe(Effect.provide(layer))
  })
})
