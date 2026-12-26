import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Option } from 'effect'

import * as ProfileVisibilityPolicy from './ProfileVisibilityPolicy.js'

const owner = UserId.make('0190a000-0000-7000-8000-000000000001')
const other = UserId.make('0190a000-0000-7000-8000-000000000002')

describe('ProfileVisibilityPolicy', () => {
  it.each([
    { privateProfile: false, viewer: 'another account', viewerId: other, visible: true },
    { privateProfile: false, viewer: 'the owner', viewerId: owner, visible: true },
    { privateProfile: true, viewer: 'another account', viewerId: other, visible: false },
    { privateProfile: true, viewer: 'the owner', viewerId: owner, visible: true },
  ])(
    'a profile with privacy $privateProfile is visible to $viewer: $visible',
    ({ privateProfile, viewerId, visible }) => {
      const profile = { userId: owner, name: 'Anna', image: Option.none(), privateProfile }

      expect(ProfileVisibilityPolicy.canViewProfile(viewerId, profile)).toBe(visible)
    },
  )
})
