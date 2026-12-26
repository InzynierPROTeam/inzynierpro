import { describe, expect, it } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { type Journal, makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { StaffAccess } from './StaffAccess.js'
import { StaffChanges } from './StaffChanges.js'

const change = { operation: 'add_team_member', targetId: StaffPorts.learner } as const

const notingChecks = (journal: Journal) =>
  StaffChanges.layer.pipe(
    Layer.provide(
      Layer.mock(StaffAccess)({
        require: (_userId, permission) => journal.note(`check ${permission}`),
      }),
    ),
    Layer.provide(StaffPorts.staffPorts(journal)),
  )

describe('StaffChanges', () => {
  it.effect('locks, checks the permission, changes and records, in that order', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffChanges = yield* StaffChanges

      const result = yield* staffChanges.perform(
        StaffPorts.manager,
        teamManagePermission,
        journal.note('change').pipe(Effect.as('done')),
        () => change,
      )

      expect(result).toBe('done')
      expect(journal.entries).toEqual([
        'lock',
        'check team:manage',
        'change',
        'activity add_team_member by account',
      ])
    }).pipe(Effect.provide(notingChecks(journal)))
  })

  it.effect('neither changes nor records without the permission', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffChanges = yield* StaffChanges

      const refusal = yield* Effect.flip(
        staffChanges.perform(
          StaffPorts.member,
          teamManagePermission,
          journal.note('change'),
          () => change,
        ),
      )

      expect(refusal).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
      expect(journal.entries).toEqual(['lock'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })

  it.effect('records nothing when the change is refused', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffChanges = yield* StaffChanges

      yield* Effect.flip(
        staffChanges.perform(
          StaffPorts.manager,
          teamManagePermission,
          Effect.fail('refused'),
          () => change,
        ),
      )

      expect(journal.entries).toEqual(['lock'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })

  it.effect('locks access and records an activity on their own', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const staffChanges = yield* StaffChanges

      yield* staffChanges.lockAccess
      yield* staffChanges.record({ operation: 'bootstrap_staff', targetId: StaffPorts.learner })

      expect(journal.entries).toEqual(['lock', 'activity bootstrap_staff by bootstrap'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
