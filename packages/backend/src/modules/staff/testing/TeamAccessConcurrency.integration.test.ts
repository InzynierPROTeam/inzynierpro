import { expect } from '@effect/vitest'
import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type { UserAccess } from '@inzpro/domain/common/permission'
import { noTeamAccess, teamManagePermission } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as BootstrapStaffCommand from '../application/BootstrapStaffCommand.js'
import * as ChangeTeamMemberAccessCommand from '../application/ChangeTeamMemberAccessCommand.js'
import { StaffAlreadyBootstrapped } from '../application/StaffApplicationErrors.js'
import { StaffChanges } from '../application/StaffChanges.js'
import { LastAdmin } from '../domain/StaffErrors.js'
import * as StaffMembers from './StaffMembers.js'

const asStaff = { role: staffRole, permissions: [] } satisfies TeamAccess
const asManager = { role: staffRole, permissions: [teamManagePermission] } satisfies TeamAccess
const admin: UserAccess = { role: adminRole, permissions: [] }

const revoke = Effect.fnUntraced(function* (lead: StaffMembers.Visitor) {
  const staffChanges = yield* StaffChanges

  yield* staffChanges.lockAccess
  yield* StaffMembers.grantAccess(lead.userId, noTeamAccess)
})

integration('concurrent changes of team access', shared => {
  shared.layer(onTestDatabase(StaffMembers.staffModule))(it => {
    it.effect.each(['adding', 'changing', 'removing'] as const)(
      'refuse %s when access is revoked while the request waits',
      kind =>
        Effect.gen(function* () {
          const lead = yield* StaffMembers.staffVisitor(asManager)
          const person = yield* StaffMembers.namedVisitor('Jan Kowalski')
          const params = { userId: person.userId }

          if (kind !== 'adding') {
            yield* StaffMembers.grantAccess(person.userId, asStaff)
          }

          const requests = {
            adding: StaffMembers.outcomeOf(
              lead.client.Staff.AddTeamMember({
                payload: { email: person.email, access: asStaff },
              }),
            ),
            changing: StaffMembers.outcomeOf(
              lead.client.Staff.ChangeTeamMemberAccess({
                params,
                payload: { access: asManager },
              }),
            ),
            removing: StaffMembers.outcomeOf(lead.client.Staff.RemoveTeamMember({ params })),
          }

          const [, refusal] = yield* overlap(revoke(lead), requests[kind])

          expect(refusal).toBe('StaffPermissionRequired')
        }),
    )
  })

  shared.layer(onOwnServer('team_race', StaffMembers.staffModule))(it => {
    it.effect('open the bootstrap to one of two, then keep one of two leaving admins', () =>
      Effect.gen(function* () {
        const first = yield* signedInVisitor
        const second = yield* signedInVisitor

        const [, closed] = yield* overlap(
          BootstrapStaffCommand.execute(first.email),
          Effect.flip(BootstrapStaffCommand.execute(second.email)),
        )

        expect(closed).toEqual(new StaffAlreadyBootstrapped())

        yield* StaffMembers.grantAccess(second.userId, admin)

        const stepDown = ({ userId }: StaffMembers.Visitor) =>
          ChangeTeamMemberAccessCommand.execute({ actorId: userId, userId, access: asStaff })

        const [, refused] = yield* overlap(stepDown(first), Effect.flip(stepDown(second)))

        expect(refused).toEqual(new LastAdmin())
      }),
    )
  })
})
