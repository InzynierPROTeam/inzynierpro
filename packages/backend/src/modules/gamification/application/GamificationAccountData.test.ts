import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { GamificationAccountData } from './GamificationAccountData.js'
import { StreakRepository } from './ports/StreakRepository.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')

describe('GamificationAccountData', () => {
  it.effect('forgets the XP and the streak of the account', () => {
    const forgotten: Array<string> = []

    const forget = (what: string) => (account: UserId) =>
      Effect.sync(() => {
        forgotten.push(`${what} ${account}`)
      })

    return Effect.gen(function* () {
      const gamificationAccountData = yield* GamificationAccountData

      yield* gamificationAccountData.forgetAccount(userId)

      expect(forgotten).toEqual([`xp ${userId}`, `streak ${userId}`])
    }).pipe(
      Effect.provide(
        GamificationAccountData.layer.pipe(
          Layer.provide([
            Layer.mock(XpLedgerRepository, { deleteAccount: forget('xp') }),
            Layer.mock(StreakRepository, { deleteAccount: forget('streak') }),
          ]),
        ),
      ),
    )
  })
})
