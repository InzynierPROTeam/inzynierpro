import { expect } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { StaffAccessReader } from '../../application/ports/StaffAccessReader.js'
import { StaffRepository } from '../../application/ports/StaffRepository.js'
import { TeamReader } from '../../application/ports/TeamReader.js'
import { StaffChanges } from '../../application/StaffChanges.js'
import type { AccessChangeRecord, PermissionGrant } from '../../domain/AccessChange.js'
import * as StaffMembers from '../../testing/StaffMembers.js'

const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

const historyOf = (userId: Effect.Success<typeof newAccount>) =>
  TeamReader.use(teamReader => teamReader.findAccessHistoryPage(userId, {})).pipe(
    Effect.map(page => page.data),
  )

integration('the SQL staff repository', shared => {
  shared.layer(onTestDatabase(StaffMembers.staffModule))(it => {
    it.effect('changes the role and grants a permission once', () =>
      Effect.gen(function* () {
        const staffRepository = yield* StaffRepository
        const staffAccessReader = yield* StaffAccessReader
        const userId = yield* newAccount
        const grant: PermissionGrant = { userId, permission: teamManagePermission }

        yield* staffRepository.changeRole(userId, staffRole)
        yield* staffRepository.addPermission(grant, at)
        yield* staffRepository.addPermission(grant, at)

        expect(yield* staffAccessReader.findAccess(userId)).toEqual(
          Option.some({ role: staffRole, permissions: [teamManagePermission] }),
        )

        yield* staffRepository.deletePermission(grant)

        expect(yield* staffAccessReader.findAccess(userId)).toEqual(
          Option.some({ role: staffRole, permissions: [] }),
        )
      }),
    )

    it.effect('forgets an account as actor, target and permission holder', () =>
      Effect.gen(function* () {
        const staffRepository = yield* StaffRepository
        const staffAccessReader = yield* StaffAccessReader
        const teamReader = yield* TeamReader
        const userId = yield* newAccount
        const colleague = yield* newAccount

        const change = {
          item: teamManagePermission,
          change: 'added',
          actorKind: 'account',
          changedAt: at,
        } satisfies Partial<AccessChangeRecord>

        yield* staffRepository.addPermission({ userId, permission: teamManagePermission }, at)
        yield* staffRepository.addAccessChange({
          ...change,
          actorUserId: Option.some(colleague),
          targetUserId: Option.some(userId),
        })
        yield* staffRepository.addAccessChange({
          ...change,
          actorUserId: Option.some(userId),
          targetUserId: Option.some(colleague),
        })
        yield* staffRepository.addActivity({
          actorKind: 'account',
          actorUserId: Option.some(userId),
          operation: 'add_team_member',
          targetUserId: Option.some(colleague),
          resourceId: Option.none(),
          occurredAt: at,
        })

        const activity = yield* teamReader.findActivityPage({ actorId: Option.some(userId) })

        expect(activity.data).toMatchObject([
          { operation: 'add_team_member', targetId: Option.some(colleague), occurredAt: at },
        ])

        yield* staffRepository.forgetAccount(userId)

        expect(yield* historyOf(userId)).toEqual([])
        expect(yield* historyOf(colleague)).toMatchObject([{ actorAccount: Option.none() }])
        expect(yield* staffAccessReader.findAccess(userId)).toMatchObject(
          Option.some({ permissions: [] }),
        )
      }),
    )

    it.effect('refuses a change outside a transaction, where the lock would not hold', () =>
      Effect.gen(function* () {
        const staffChanges = yield* StaffChanges
        const userId = yield* newAccount
        let ran = false

        const refusal = yield* Effect.flip(
          staffChanges.perform(
            userId,
            teamManagePermission,
            Effect.sync(() => {
              ran = true
            }),
            () => ({ operation: 'add_team_member', targetId: userId }),
          ),
        )

        expect(refusal).toMatchObject({ service: 'StaffRepository' })
        expect(ran).toBe(false)
      }),
    )

    it.effect('lets one change of access wait for another', () =>
      Effect.gen(function* () {
        const staffRepository = yield* StaffRepository
        const transaction = yield* Transaction
        const order: Array<string> = []
        const note = (step: string) => Effect.sync(() => order.push(step))

        yield* overlap(
          staffRepository.lockAccess.pipe(Effect.andThen(note('first'))),
          transaction.run(staffRepository.lockAccess.pipe(Effect.andThen(note('second')))),
        )

        expect(order).toEqual(['first', 'second'])
      }),
    )
  })
})
