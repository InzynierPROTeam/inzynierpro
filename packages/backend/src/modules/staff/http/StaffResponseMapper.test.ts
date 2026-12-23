import { describe, expect, it } from '@effect/vitest'
import {
  AccessHistoryEntry,
  StaffActivityEntry,
  TeamMember,
} from '@inzpro/api-contracts/modules/staff/responses'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { StaffAccessChangeId } from '@inzpro/domain/modules/staff/staff-access-change'
import { StaffActivityId } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Option, Schema } from 'effect'

import * as StaffResponseMapper from './StaffResponseMapper.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const email = Email.make('anna@example.com')
const at = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const actor = { kind: 'account' as const, userId, name: 'Anna Nowak', email }

describe('StaffResponseMapper', () => {
  it.each([Option.none<string>(), Option.some('https://example.com/anna.png')])(
    'maps a team member with the image %s',
    image => {
      const response = StaffResponseMapper.toResponse({
        userId,
        name: 'Anna Nowak',
        email,
        image,
        role: 'staff',
        permissions: ['team:manage'],
      })

      expect(response.image).toBe(Option.getOrNull(image))
      expect(Schema.is(TeamMember)(response)).toBe(true)
    },
  )

  it('maps an entry of the access history', () => {
    const response = StaffResponseMapper.toAccessHistoryResponse({
      id: StaffAccessChangeId.make('0190a000-0000-7000-8000-000000000002'),
      item: 'staff',
      change: 'added',
      actor,
      changedAt: at,
    })

    expect(response.changedAt).toBe('2026-11-13T08:00:00.000Z')
    expect(Schema.is(AccessHistoryEntry)(response)).toBe(true)
  })

  it.each([Option.none<Uuid>(), Option.some(Uuid.make('0190a000-0000-7000-8000-000000000003'))])(
    'maps an activity entry with the target %s',
    targetId => {
      const response = StaffResponseMapper.toActivityResponse({
        id: StaffActivityId.make('0190a000-0000-7000-8000-000000000004'),
        operation: 'note_work',
        targetId,
        actor,
        occurredAt: at,
      })

      expect(response.targetId).toBe(Option.getOrNull(targetId))
      expect(Schema.is(StaffActivityEntry)(response)).toBe(true)
    },
  )
})
