import { expect } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { UserAccess } from '@inzpro/domain/common/permission'
import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { teamEmailColumn } from '@inzpro/domain/modules/staff/team'
import { DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StaffRepository } from '../../application/ports/StaffRepository.js'
import { TeamReader, type TeamPageRequest } from '../../application/ports/TeamReader.js'
import * as StaffMembers from '../../testing/StaffMembers.js'

const staff: UserAccess = { role: staffRole, permissions: [] }

const uniqueTag = SecureRandom.SecureRandom.pipe(
  Effect.flatMap(secureRandom => secureRandom.uuidV7()),
  Effect.map(id => id.slice(-8)),
)

const idsOf = (request: TeamPageRequest) =>
  TeamReader.use(teamReader => teamReader.findMemberPage(request)).pipe(
    Effect.map(page => page.data.map(({ userId }) => userId)),
  )

integration('the SQL team reader', shared => {
  shared.layer(onTestDatabase(StaffMembers.staffModule))(it => {
    it.effect('pages current members, searched by name or e-mail', () =>
      Effect.gen(function* () {
        const teamReader = yield* TeamReader
        const tag = yield* uniqueTag

        const adam = yield* StaffMembers.staffVisitor(
          { role: staffRole, permissions: [teamManagePermission] },
          `Adam ${tag}`,
        )

        const beata = yield* StaffMembers.staffVisitor(staff, `beata ${tag}`)
        const former = yield* StaffMembers.staffVisitor(staff, `Celina ${tag}`)

        yield* StaffMembers.grantAccess(former.userId, noTeamAccess)

        const first = yield* teamReader.findMemberPage({ search: tag, limit: PageLimit.make(1) })

        expect(first.data).toEqual([
          {
            userId: adam.userId,
            name: `Adam ${tag}`,
            email: adam.email,
            image: Option.none(),
            role: staffRole,
            permissions: [teamManagePermission],
          },
        ])
        expect(first.meta).toEqual({ total: 2, page: 1, limit: 1, offset: 0 })
        expect(
          yield* idsOf({ search: tag, limit: PageLimit.make(1), page: PageNumber.make(2) }),
        ).toEqual([beata.userId])
        expect(yield* idsOf({ search: adam.email.toUpperCase() })).toEqual([adam.userId])
        expect(yield* idsOf({ search: `${tag}%` })).toEqual([])
        expect(yield* idsOf({ search: tag, sortDirection: 'desc' })).toEqual([
          beata.userId,
          adam.userId,
        ])

        yield* beata.client.AccountDeletion.DeleteAccount()

        expect(yield* idsOf({ search: tag })).toEqual([adam.userId])
        expect(yield* teamReader.findMember(beata.userId)).toEqual(Option.none())
      }),
    )

    it.effect('sorts by e-mail and keeps the total on a page past the end', () =>
      Effect.gen(function* () {
        const teamReader = yield* TeamReader
        const tag = yield* uniqueTag
        const zofia = yield* StaffMembers.staffVisitor(staff, `Zofia ${tag}`)
        const adam = yield* StaffMembers.staffVisitor(staff, `Adam ${tag}`)

        const byEmail = [zofia, adam]
          .toSorted((left, right) => left.email.localeCompare(right.email))
          .map(({ userId }) => userId)

        expect(yield* idsOf({ search: tag, sortBy: teamEmailColumn })).toEqual(byEmail)
        expect(
          yield* idsOf({ search: tag, sortBy: teamEmailColumn, sortDirection: 'desc' }),
        ).toEqual(byEmail.toReversed())

        const past = yield* teamReader.findMemberPage({
          search: tag,
          limit: PageLimit.make(2),
          page: PageNumber.make(3),
        })

        expect(past.data).toEqual([])
        expect(past.meta).toEqual({ total: 2, page: 3, limit: 2, offset: 4 })
      }),
    )

    it.effect('pages activity and access history, newest first', () =>
      Effect.gen(function* () {
        const teamReader = yield* TeamReader
        const staffRepository = yield* StaffRepository
        const former = yield* StaffMembers.staffVisitor(staff)
        const actorId = Option.some(former.userId)

        yield* StaffMembers.grantAccess(former.userId, noTeamAccess)

        for (const [operation, hour] of [
          ['add_team_member', '08'],
          ['remove_team_member', '09'],
        ] as const) {
          yield* staffRepository.addActivity({
            operation,
            actorKind: 'account',
            actorUserId: actorId,
            targetUserId: Option.none(),
            resourceId: Option.none(),
            occurredAt: DateTime.makeUnsafe(`2026-11-13T${hour}:00:00.000Z`),
          })
        }

        const second = { limit: PageLimit.make(1), page: PageNumber.make(2) }
        const activity = yield* teamReader.findActivityPage({ ...second, actorId })
        const history = yield* teamReader.findAccessHistoryPage(former.userId, second)

        expect(activity.data).toMatchObject([{ operation: 'add_team_member' }])
        expect(activity.meta).toEqual({ total: 2, page: 2, limit: 1, offset: 1 })
        expect(history.data).toMatchObject([{ change: 'added' }])
        expect(history.meta).toEqual({ total: 2, page: 2, limit: 1, offset: 1 })
      }),
    )

    it.effect('breaks a tie of names by the account, in both directions', () =>
      Effect.gen(function* () {
        const tag = yield* uniqueTag
        const ids: Array<UserId> = []

        for (const name of [`Jan ${tag}`, `Jan ${tag}`, `Jan ${tag}`]) {
          ids.push((yield* StaffMembers.staffVisitor(staff, name)).userId)
        }

        expect(yield* idsOf({ search: tag })).toEqual([...ids].sort())
        expect(yield* idsOf({ search: tag, sortDirection: 'desc' })).toEqual(
          [...ids].sort().toReversed(),
        )
      }),
    )

    it.effect('still opens a former member, but not an account that was never in the team', () =>
      Effect.gen(function* () {
        const teamReader = yield* TeamReader
        const former = yield* StaffMembers.staffVisitor(staff)
        const learner = yield* StaffMembers.namedVisitor('Jan Kowalski')

        yield* StaffMembers.grantAccess(former.userId, noTeamAccess)

        expect(yield* teamReader.findMember(former.userId)).toMatchObject(
          Option.some({ role: 'user', permissions: [] }),
        )
        expect(yield* teamReader.findMember(learner.userId)).toEqual(Option.none())

        const history = yield* teamReader.findAccessHistoryPage(former.userId, {})

        expect(history.data).toMatchObject([
          { item: staffRole, change: 'removed', actorKind: 'seed', actorAccount: Option.none() },
          { item: staffRole, change: 'added', actorKind: 'seed', actorAccount: Option.none() },
        ])
      }),
    )
  })
})
