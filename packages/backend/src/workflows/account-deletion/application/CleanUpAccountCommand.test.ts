import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { assignedPaths, cleanupStubs } from '../testing/CleanupStubs.js'
import * as CleanUpAccountCommand from './CleanUpAccountCommand.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000009')

describe('CleanUpAccountCommand', () => {
  it.effect('removes everything of the account under its lock, the account last, at once', () => {
    const { journal, layer } = cleanupStubs()

    const pathDeletions = assignedPaths.flatMap(pathId =>
      ['mock exams', 'written study', 'oral study', 'preparation'].map(
        owner => `reset ${owner} of ${pathId}`,
      ),
    )

    return Effect.gen(function* () {
      expect(yield* CleanUpAccountCommand.execute(userId)).toBe(true)
      expect(journal.entries.slice(0, 2)).toEqual(['begin', 'lock account'])
      expect(journal.entries.slice(-2)).toEqual(['delete user', 'commit'])
      expect(journal.entries.slice(2, -2).toSorted()).toEqual(
        [
          'lock paths',
          ...pathDeletions,
          'find texts',
          'check 0190a000-0000-7000-8000-000000000003',
          'forget written study',
          'forget oral study',
          'forget gamification',
          'forget submissions',
          'forget notifications',
          'forget staff',
          'forget preparation',
        ].toSorted(),
      )

      expect(
        journal.entries.filter(entry => /^(?:find|check|forget submissions)/.test(entry)),
      ).toEqual(['find texts', 'forget submissions', 'check 0190a000-0000-7000-8000-000000000003'])

      for (const deletion of pathDeletions) {
        expect(journal.entries.indexOf(deletion)).toBeGreaterThan(
          journal.entries.indexOf('lock paths'),
        )
        expect(journal.entries.indexOf(deletion)).toBeLessThan(
          journal.entries.indexOf('forget preparation'),
        )
      }
    }).pipe(Effect.provide(layer))
  })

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
