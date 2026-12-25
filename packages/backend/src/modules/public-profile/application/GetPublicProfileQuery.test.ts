import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Effect, Layer, Option } from 'effect'
import { AccountProgress } from '~backend/modules/gamification/public.js'
import { UserProfiles } from '~backend/modules/identity/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'

import * as GetPublicProfileQuery from './GetPublicProfileQuery.js'
import { ProfileNotFound } from './PublicProfileApplicationErrors.js'

const owner = UserId.make('10000000-0000-7000-8000-000000000001')

const viewer = UserId.make('10000000-0000-7000-8000-000000000002')

const profileOf = (privateProfile: boolean) => ({
  userId: owner,
  name: 'Anna Nowak',
  image: Option.none<string>(),
  privateProfile,
})

const progress = {
  totalXp: LearningXp.make(30),
  badges: [],
  currentStreak: StreakLength.make(2),
}

const profiles = (privateProfile: boolean) =>
  Layer.mock(UserProfiles)({
    findProfile: id =>
      Effect.succeed(id === owner ? Option.some(profileOf(privateProfile)) : Option.none()),
  })

const owned = Layer.mergeAll(
  Layer.mock(AccountProgress)({
    find: id => (id === owner ? Effect.succeed(progress) : Effect.die(id)),
  }),
  Layer.mock(LearnerPaths)({
    active: id => (id === owner ? Effect.succeed([]) : Effect.die(id)),
  }),
)

const nothingElseRead = Layer.mergeAll(
  Layer.mock(AccountProgress)({}),
  Layer.mock(LearnerPaths)({}),
)

const assembled = (privateProfile: boolean) => ({
  profile: profileOf(privateProfile),
  ...progress,
  paths: [],
})

describe('GetPublicProfileQuery', () => {
  it.effect('assembles the progress and paths of the profile owner, not of the viewer', () =>
    Effect.gen(function* () {
      expect(yield* GetPublicProfileQuery.execute({ viewerId: viewer, userId: owner })).toEqual(
        assembled(false),
      )
    }).pipe(Effect.provide(Layer.merge(profiles(false), owned))),
  )

  it.effect('shows a private profile to its owner', () =>
    Effect.gen(function* () {
      expect(yield* GetPublicProfileQuery.execute({ viewerId: owner, userId: owner })).toEqual(
        assembled(true),
      )
    }).pipe(Effect.provide(Layer.merge(profiles(true), owned))),
  )

  it.effect('refuses a private profile to others without reading anything else', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetPublicProfileQuery.execute({ viewerId: viewer, userId: owner }),
      )

      expect(failure).toEqual(new ProfileNotFound())
    }).pipe(Effect.provide(Layer.merge(profiles(true), nothingElseRead))),
  )

  it.effect('refuses an account that has no profile', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetPublicProfileQuery.execute({ viewerId: owner, userId: viewer }),
      )

      expect(failure).toEqual(new ProfileNotFound())
    }).pipe(Effect.provide(Layer.merge(profiles(false), nothingElseRead))),
  )
})
