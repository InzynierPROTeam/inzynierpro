import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import {
  AdminRoleRequired,
  LastAdminRequired,
  StaffAccountNotFound,
  TeamMemberExists,
  TeamMemberNotFound,
} from '@inzpro/api-contracts/modules/staff/errors'
import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import { Email } from '@inzpro/domain/common/email'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import type { UserAccess } from '@inzpro/domain/common/permission'
import {
  noTeamAccess,
  teamManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as StaffMembers from '../testing/StaffMembers.js'

const asStaff = { role: staffRole, permissions: [] } satisfies TeamAccess
const asManager = { role: staffRole, permissions: [teamManagePermission] } satisfies TeamAccess
const asAdmin = { role: adminRole } satisfies TeamAccess
const admin: UserAccess = { role: adminRole, permissions: [] }

const manager = StaffMembers.staffVisitor(asManager)

const operationsOn = (
  { client }: StaffMembers.Visitor,
  userId: UserId,
  email: Email,
  access: TeamAccess = asStaff,
) => [
  StaffMembers.outcomeOf(client.Staff.ListStaffActivity({ query: {} })),
  StaffMembers.outcomeOf(client.Staff.ListTeam({ query: {} })),
  StaffMembers.outcomeOf(client.Staff.GetTeamMember({ params: { userId } })),
  StaffMembers.outcomeOf(client.Staff.ListAccessHistory({ params: { userId }, query: {} })),
  StaffMembers.outcomeOf(client.Staff.AddTeamMember({ payload: { email, access } })),
  StaffMembers.outcomeOf(
    client.Staff.ChangeTeamMemberAccess({ params: { userId }, payload: { access } }),
  ),
  StaffMembers.outcomeOf(client.Staff.RemoveTeamMember({ params: { userId } })),
]

integration('the staff endpoints', shared => {
  shared.layer(onTestDatabase(StaffMembers.staffModule))(it => {
    it.effect('answer nobody who is signed out', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        expect(yield* Effect.flip(client.Staff.ListTeam({ query: {} }))).toEqual(
          new Unauthenticated(),
        )
      }),
    )

    it.effect.each([
      { holder: 'a learner', access: noTeamAccess },
      { holder: 'staff without team management', access: asStaff },
    ])('refuse every team operation to $holder', ({ access }) =>
      Effect.gen(function* () {
        const outsider = yield* StaffMembers.staffVisitor(access)
        const member = yield* StaffMembers.staffVisitor(asStaff)

        const refusals = yield* Effect.all(
          operationsOn(outsider, member.userId, member.email, asManager),
        )

        expect(refusals).toEqual(refusals.map(() => 'StaffPermissionRequired'))
      }),
    )

    it.effect('keep the admin role in the hands of admins', () =>
      Effect.gen(function* () {
        const lead = yield* manager
        const boss = yield* StaffMembers.staffVisitor(admin)
        const newcomer = yield* StaffMembers.namedVisitor('Jan Kowalski')
        const member = yield* StaffMembers.staffVisitor(asStaff)

        const failures = yield* Effect.all([
          Effect.flip(
            lead.client.Staff.AddTeamMember({
              payload: { email: newcomer.email, access: asAdmin },
            }),
          ),
          Effect.flip(
            lead.client.Staff.ChangeTeamMemberAccess({
              params: { userId: member.userId },
              payload: { access: asAdmin },
            }),
          ),
          Effect.flip(
            lead.client.Staff.ChangeTeamMemberAccess({
              params: { userId: boss.userId },
              payload: { access: asStaff },
            }),
          ),
          Effect.flip(lead.client.Staff.RemoveTeamMember({ params: { userId: boss.userId } })),
        ])

        expect(failures).toEqual(failures.map(() => new AdminRoleRequired()))
        expect(
          yield* boss.client.Staff.ChangeTeamMemberAccess({
            params: { userId: member.userId },
            payload: { access: asAdmin },
          }),
        ).toMatchObject({ role: adminRole, permissions: [] })
      }),
    )

    it.effect('add, change and remove a member with history and activity', () =>
      Effect.gen(function* () {
        const lead = yield* manager
        const person = yield* StaffMembers.namedVisitor('Piotr Zieliński')
        const params = { userId: person.userId }

        const added = yield* lead.client.Staff.AddTeamMember({
          payload: { email: Email.make(person.email.toUpperCase()), access: asManager },
        })

        expect(added).toEqual({
          userId: person.userId,
          name: 'Piotr Zieliński',
          email: person.email,
          image: null,
          ...asManager,
        })
        expect(
          yield* Effect.flip(
            lead.client.Staff.AddTeamMember({
              payload: { email: person.email, access: asStaff },
            }),
          ),
        ).toEqual(new TeamMemberExists())

        expect(
          yield* lead.client.Staff.ChangeTeamMemberAccess({
            params,
            payload: { access: asStaff },
          }),
        ).toMatchObject(asStaff)

        expect(yield* person.client.Identity.GetCurrentSession()).toMatchObject(asStaff)

        yield* lead.client.Staff.RemoveTeamMember({ params })

        expect(yield* person.client.Identity.GetCurrentSession()).toMatchObject(noTeamAccess)
        expect(yield* lead.client.Staff.GetTeamMember({ params })).toMatchObject({
          role: 'user',
          permissions: [],
        })

        const history = yield* lead.client.Staff.ListAccessHistory({ params, query: {} })

        expect(history.meta.total).toBe(4)
        expect(history.data[0]).toMatchObject({
          change: 'removed',
          item: staffRole,
          actor: { kind: 'account', userId: lead.userId, email: lead.email },
        })

        const activity = yield* lead.client.Staff.ListStaffActivity({
          query: { actorId: lead.userId },
        })

        expect(activity.data.map(({ operation, targetId }) => [operation, targetId])).toEqual([
          ['remove_team_member', person.userId],
          ['change_team_member_access', person.userId],
          ['add_team_member', person.userId],
        ])

        const secondPage = yield* lead.client.Staff.ListStaffActivity({
          query: { actorId: lead.userId, limit: PageLimit.make(1), page: PageNumber.make(2) },
        })

        expect(secondPage.data).toMatchObject([{ operation: 'change_team_member_access' }])
        expect(secondPage.meta).toEqual({ total: 3, page: 2, limit: 1, offset: 1 })

        const removedAgain = yield* Effect.all([
          Effect.flip(lead.client.Staff.RemoveTeamMember({ params })),
          Effect.flip(
            lead.client.Staff.ChangeTeamMemberAccess({ params, payload: { access: asStaff } }),
          ),
        ])

        expect(removedAgain).toEqual(removedAgain.map(() => new TeamMemberNotFound()))
      }),
    )

    it.effect('know no member for an account that was never in the team', () =>
      Effect.gen(function* () {
        const lead = yield* manager
        const learner = yield* StaffMembers.namedVisitor('Jan Kowalski')
        const params = { userId: learner.userId }

        const failures = yield* Effect.all([
          Effect.flip(lead.client.Staff.GetTeamMember({ params })),
          Effect.flip(lead.client.Staff.ListAccessHistory({ params, query: {} })),
          Effect.flip(
            lead.client.Staff.ChangeTeamMemberAccess({ params, payload: { access: asStaff } }),
          ),
          Effect.flip(lead.client.Staff.RemoveTeamMember({ params })),
        ])

        expect(failures).toEqual(failures.map(() => new TeamMemberNotFound()))
        expect(
          yield* Effect.flip(
            lead.client.Staff.AddTeamMember({
              payload: { email: Email.make('nobody@example.com'), access: asStaff },
            }),
          ),
        ).toEqual(new StaffAccountNotFound())
      }),
    )

    it.effect('show a deleted actor and target without their accounts', () =>
      Effect.gen(function* () {
        const lead = yield* manager
        const reviewer = yield* manager
        const person = yield* StaffMembers.namedVisitor('Jan Kowalski')

        yield* lead.client.Staff.AddTeamMember({
          payload: { email: person.email, access: asStaff },
        })
        yield* person.client.AccountDeletion.DeleteAccount()

        expect(
          yield* lead.client.Staff.ListStaffActivity({ query: { actorId: lead.userId } }),
        ).toMatchObject({ data: [{ targetId: null }] })

        const other = yield* StaffMembers.namedVisitor('Ewa Lis')

        yield* lead.client.Staff.AddTeamMember({
          payload: { email: other.email, access: asStaff },
        })
        yield* lead.client.AccountDeletion.DeleteAccount()

        expect(
          yield* reviewer.client.Staff.ListStaffActivity({ query: { actorId: lead.userId } }),
        ).toMatchObject({ data: [], meta: { total: 0 } })
        expect(
          yield* reviewer.client.Staff.ListAccessHistory({
            params: { userId: other.userId },
            query: {},
          }),
        ).toMatchObject({ data: [{ actor: { kind: 'deleted' } }] })
        expect(
          yield* Effect.flip(
            reviewer.client.Staff.GetTeamMember({ params: { userId: lead.userId } }),
          ),
        ).toEqual(new TeamMemberNotFound())
      }),
    )

    it.effect('record what other modules change for the team', () =>
      Effect.gen(function* () {
        const editor = yield* StaffMembers.staffVisitor({
          role: staffRole,
          permissions: [teamManagePermission, workItemsHandlePermission],
        })

        const { id } = yield* editor.client.WorkItems.CreateTask({
          payload: { title: 'Review question', description: '', priority: 'high', targets: [] },
        })

        yield* editor.client.WorkItems.NoteWork({
          params: { id },
          payload: { note: 'Private note' },
        })

        const activity = yield* editor.client.Staff.ListStaffActivity({
          query: { actorId: editor.userId },
        })

        expect(activity.data.map(({ operation, targetId }) => [operation, targetId])).toEqual([
          ['note_work', id],
          ['create_task', id],
        ])
      }),
    )

    it.effect.each([
      'team?sortBy=image',
      'team?sortBy=id%3B%20DROP%20TABLE%20users',
      'team?page=9007199254740991',
      'activity?limit=0',
    ])('reject the query %s', path =>
      Effect.gen(function* () {
        const lead = yield* manager

        const response = yield* Effect.promise(() =>
          lead.jar.fetch(new URL(`/api/v1/admin/${path}`, lead.baseUrl)),
        )

        expect(response.status).toBe(400)
      }),
    )
  })

  shared.layer(onOwnServer('last_admin', StaffMembers.staffModule))(it => {
    it.effect('keep the last admin, not counting one pending deletion', () =>
      Effect.gen(function* () {
        const boss = yield* StaffMembers.staffVisitor(admin)
        const leaving = yield* StaffMembers.staffVisitor(admin)
        const params = { userId: boss.userId }

        yield* leaving.client.AccountDeletion.DeleteAccount()

        const failures = yield* Effect.all([
          Effect.flip(
            boss.client.Staff.ChangeTeamMemberAccess({ params, payload: { access: asManager } }),
          ),
          Effect.flip(boss.client.Staff.RemoveTeamMember({ params })),
        ])

        expect(failures).toEqual(failures.map(() => new LastAdminRequired()))
      }),
    )

    it.effect('answer a manager who gives up team management with their new access', () =>
      Effect.gen(function* () {
        const lead = yield* manager

        expect(
          yield* lead.client.Staff.ChangeTeamMemberAccess({
            params: { userId: lead.userId },
            payload: { access: asStaff },
          }),
        ).toMatchObject(asStaff)
      }),
    )
  })
})
