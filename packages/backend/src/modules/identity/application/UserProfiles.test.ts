import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'

import { ProfileReader } from './ports/ProfileReader.js'
import { UserProfiles } from './UserProfiles.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const profile = { userId, name: 'Anna', image: Option.none(), privateProfile: true }

describe('UserProfiles', () => {
  it.effect('finds the profile of an account, private ones included', () =>
    Effect.gen(function* () {
      const userProfiles = yield* UserProfiles

      expect(yield* userProfiles.findProfile(userId)).toEqual(Option.some(profile))
    }).pipe(
      Effect.provide(
        UserProfiles.layer.pipe(
          Layer.provide(
            Layer.mock(ProfileReader)({
              findProfile: () => Effect.succeedSome(profile),
            }),
          ),
        ),
      ),
    ),
  )
})
