import { describe, expect, it } from '@effect/vitest'
import { Email } from '@inzpro/domain/common/email'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { StaffAccessChangeId } from '@inzpro/domain/modules/staff/staff-access-change'
import { StaffActivityId } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Option } from 'effect'

import * as StaffActorPolicy from './StaffActorPolicy.js'

const account = {
  userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  name: 'Anna Nowak',
  email: Email.make('anna@example.com'),
}

const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

const activity = {
  id: StaffActivityId.make('0190a000-0000-7000-8000-000000000002'),
  operation: 'add_team_member' as const,
  targetId: Option.none(),
  occurredAt: at,
}

const change = {
  id: StaffAccessChangeId.make('0190a000-0000-7000-8000-000000000003'),
  item: 'staff' as const,
  change: 'added' as const,
  changedAt: at,
}

describe('StaffActorPolicy', () => {
  it.each([
    {
      actor: 'an account',
      actorKind: 'account' as const,
      actorAccount: Option.some(account),
      shown: { kind: 'account', ...account },
    },
    {
      actor: 'an account that is gone',
      actorKind: 'account' as const,
      actorAccount: Option.none(),
      shown: { kind: 'deleted' },
    },
    {
      actor: 'the bootstrap',
      actorKind: 'bootstrap' as const,
      actorAccount: Option.none(),
      shown: { kind: 'bootstrap' },
    },
  ])('shows $actor in activity and history', ({ actorKind, actorAccount, shown }) => {
    expect(StaffActorPolicy.toActivityEntry({ ...activity, actorKind, actorAccount })).toEqual({
      ...activity,
      actor: shown,
    })
    expect(StaffActorPolicy.toAccessHistoryEntry({ ...change, actorKind, actorAccount })).toEqual({
      ...change,
      actor: shown,
    })
  })

  it('shows the seed in access history', () => {
    expect(
      StaffActorPolicy.toAccessHistoryEntry({
        ...change,
        actorKind: 'seed',
        actorAccount: Option.none(),
      }),
    ).toEqual({ ...change, actor: { kind: 'seed' } })
  })
})
