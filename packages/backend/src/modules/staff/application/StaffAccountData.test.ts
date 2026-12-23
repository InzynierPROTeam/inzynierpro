import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as StaffPorts from '../testing/StaffPorts.js'
import { StaffAccountData } from './StaffAccountData.js'

describe('StaffAccountData', () => {
  it.effect('forgets the account', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffAccountData = yield* StaffAccountData

      yield* staffAccountData.forgetAccount(StaffPorts.member)

      expect(journal.entries).toEqual(['forget member'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
