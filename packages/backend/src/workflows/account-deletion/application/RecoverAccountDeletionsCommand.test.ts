import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { AccountCleanupScheduler } from './ports/AccountCleanupScheduler.js'
import * as RecoverAccountDeletionsCommand from './RecoverAccountDeletionsCommand.js'

const now = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const anHourAgo = DateTime.makeUnsafe('2026-11-13T07:00:00.000Z')

const accountIds = Array.from({ length: 101 }, (_, index) =>
  UserId.make(`0190a000-0000-7000-8000-${String(index).padStart(12, '0')}`),
)

describe('RecoverAccountDeletionsCommand', () => {
  it.effect('offers the cleanup again for every account marked over an hour ago', () => {
    const journal = makeJournal()
    const scheduled: Array<UserId> = []

    const layer = Layer.mergeAll(
      Layer.mock(AccountDeletion)({
        findPending: ({ requestedBefore, after, limit }) =>
          journal
            .note(`find before ${DateTime.formatIso(requestedBefore)}`)
            .pipe(
              Effect.map(() =>
                accountIds
                  .filter(id =>
                    Option.match(after, { onNone: () => true, onSome: last => id > last }),
                  )
                  .slice(0, limit),
              ),
            ),
      }),
      Layer.mock(AccountCleanupScheduler)({
        scheduleAgain: (userId, at) =>
          Effect.sync(() => {
            expect(at).toEqual(now)
            scheduled.push(userId)
          }),
      }),
    )

    return Effect.gen(function* () {
      yield* TestClock.setTime(DateTime.toEpochMillis(now))
      yield* RecoverAccountDeletionsCommand.execute()

      expect(scheduled).toEqual(accountIds)
      expect(journal.entries).toEqual([
        `find before ${DateTime.formatIso(anHourAgo)}`,
        `find before ${DateTime.formatIso(anHourAgo)}`,
      ])
    }).pipe(Effect.provide(layer))
  })
})
