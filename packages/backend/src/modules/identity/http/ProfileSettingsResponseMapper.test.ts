import { describe, expect, it } from '@effect/vitest'

import * as ProfileSettingsResponseMapper from './ProfileSettingsResponseMapper.js'

describe('ProfileSettingsResponseMapper', () => {
  it('leaves out everything but the settings', () => {
    const account = { name: 'Anna', privateProfile: true, userId: 'account' }

    expect(ProfileSettingsResponseMapper.toResponse(account)).toEqual({
      name: 'Anna',
      privateProfile: true,
    })
  })
})
