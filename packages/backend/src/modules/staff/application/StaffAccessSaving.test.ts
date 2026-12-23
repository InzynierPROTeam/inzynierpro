import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { AccessActor } from '../domain/AccessChange.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'

const actor = AccessActor.Account({ userId: StaffPorts.admin })

const saveAs = Effect.fnUntraced(function* (
  userId: typeof StaffPorts.member,
  access: typeof StaffPorts.memberAccess,
) {
  const staffAccessReader = yield* StaffAccessReader
  const staffRepository = yield* StaffRepository

  yield* StaffAccessSaving.save({ staffAccessReader, staffRepository }, { userId, access, actor })
})

describe('StaffAccessSaving', () => {
  it.effect('writes the role, each permission and one history row per item', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* saveAs(StaffPorts.member, StaffPorts.managerAccess)

      expect(journal.entries).toEqual([
        'role member staff',
        'grant member team:manage',
        'added team:manage by account',
        'revoke member content:edit',
        'removed content:edit by account',
      ])
    }).pipe(Effect.provide(StaffPorts.staffPorts(journal)))
  })

  it.effect('writes nothing when the access stays the same', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* saveAs(StaffPorts.member, StaffPorts.memberAccess)

      expect(journal.entries).toEqual([])
    }).pipe(Effect.provide(StaffPorts.staffPorts(journal)))
  })
})
