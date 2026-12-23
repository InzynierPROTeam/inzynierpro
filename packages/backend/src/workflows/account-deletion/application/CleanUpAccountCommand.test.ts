import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { assignedPaths, cleanupStubs } from '../testing/CleanupStubs.js'
import * as CleanUpAccountCommand from './CleanUpAccountCommand.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

describe('CleanUpAccountCommand', () => {
  it.effect(
    'removes each assigned path, then what belongs to the account, then the account, at once',
    () => {
      const { journal, layer } = cleanupStubs()

      return Effect.gen(function* () {
        expect(yield* CleanUpAccountCommand.execute(userId)).toBe(true)
        expect(journal.entries).toEqual([
          'begin',
          'lock account',
          'lock paths',
          ...assignedPaths.flatMap(pathId => [
            `reset mock exams of ${pathId}`,
            `reset written study of ${pathId}`,
            `reset oral study of ${pathId}`,
            `reset checklists of ${pathId}`,
          ]),
          'forget written study',
          'forget oral study',
          'forget XP',
          'forget streak',
          'forget submissions',
          'forget notifications',
          'forget staff',
          'forget preparation',
          'delete user',
          'commit',
        ])
      }).pipe(Effect.provide(layer))
    },
  )

  it.effect('touches nothing of an account that is not pending deletion', () => {
    const { journal, layer } = cleanupStubs()

    return Effect.gen(function* () {
      yield* CleanUpAccountCommand.execute(userId)
      journal.entries.length = 0

      expect(yield* CleanUpAccountCommand.execute(userId)).toBe(false)
      expect(journal.entries).toEqual(['begin', 'lock account', 'commit'])
    }).pipe(Effect.provide(layer))
  })
})
