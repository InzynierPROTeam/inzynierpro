import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import { PublicProfile } from '@inzpro/api-contracts/modules/profiles/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { LearningRewards } from '~backend/modules/gamification/public.js'
import { activityOf, writtenAnswer } from '~backend/modules/gamification/testing/Activity.js'
import {
  configuration,
  onboardedLearner,
  seededSession,
} from '~backend/modules/preparation/testing/Learners.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

integration('PublicProfileHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        })

        const userId = UserId.make(yield* (yield* SecureRandom.SecureRandom).uuidV7())

        expect(
          yield* Effect.flip(client.Profiles.GetPublicProfile({ params: { userId } })),
        ).toEqual(new Unauthenticated())
      }),
    )
  })

  shared.layer(examRuntime)(it => {
    it.effect('shows the public fields, progress and active paths of the asked account only', () =>
      Effect.gen(function* () {
        const owner = yield* onboardedLearner(configuration())

        const archived = yield* owner.client.Preparation.CompleteOnboarding({
          payload: configuration(2),
        })

        const viewer = yield* onboardedLearner(configuration())

        const learningRewards = yield* LearningRewards

        yield* owner.client.Preparation.ArchivePath({
          params: { qualificationPathId: archived.qualificationPathId },
        })
        yield* owner.client.ProfileSettings.RenameProfile({ payload: { name: 'Anna Nowak' } })
        yield* learningRewards.record(
          activityOf({
            userId: owner.userId,
            pathId: owner.pathId,
            examSessionId: seededSession,
            answers: [writtenAnswer(1)],
          }),
        )

        const response = yield* Effect.promise<unknown>(async () => {
          const found = await viewer.jar.fetch(
            new URL(`/api/v1/users/${owner.userId}/profile`, viewer.baseUrl),
          )

          return found.json()
        })

        const profile = yield* Schema.decodeUnknownEffect(PublicProfile)(response, {
          onExcessProperty: 'error',
        })

        const xp = yield* owner.client.LearningXp.GetLearningXp()
        const streak = yield* owner.client.Streak.GetStreak()

        expect(xp.total).toBeGreaterThan(0)
        expect(profile).toMatchObject({
          name: 'Anna Nowak',
          image: null,
          totalXp: xp.total,
          badges: xp.badges.map(badge => ({ code: badge.code })),
          currentStreak: streak.currentStreak,
        })
        expect(profile.paths.map(path => path.specialization.id)).toEqual([
          configuration().specializationId,
        ])
        expect(
          yield* owner.client.Profiles.GetPublicProfile({ params: { userId: viewer.userId } }),
        ).toMatchObject({ totalXp: 0, badges: [], currentStreak: 0 })
      }),
    )

    it.effect('hides a private profile from others, never from its owner', () =>
      Effect.gen(function* () {
        const owner = yield* signedInVisitor
        const viewer = yield* signedInVisitor
        const params = { userId: owner.userId }

        yield* owner.client.ProfileSettings.SetProfilePrivacy({
          payload: { privateProfile: true },
        })

        expect(yield* Effect.flip(viewer.client.Profiles.GetPublicProfile({ params }))).toEqual(
          new ProfileNotFound(),
        )
        expect(
          Option.fromNullOr((yield* owner.client.Profiles.GetPublicProfile({ params })).image),
        ).toEqual(Option.none())
        expect(
          yield* viewer.client.Profiles.GetPublicProfile({ params: { userId: viewer.userId } }),
        ).toMatchObject({ paths: [] })

        yield* owner.client.ProfileSettings.SetProfilePrivacy({
          payload: { privateProfile: false },
        })

        expect(yield* viewer.client.Profiles.GetPublicProfile({ params })).toMatchObject({
          paths: [],
        })
      }),
    )

    it.effect('does not find a missing account or one waiting for deletion', () =>
      Effect.gen(function* () {
        const viewer = yield* signedInVisitor
        const leaving = yield* signedInVisitor
        const unknown = UserId.make(yield* (yield* SecureRandom.SecureRandom).uuidV7())

        yield* leaving.client.AccountDeletion.DeleteAccount()

        for (const userId of [unknown, leaving.userId]) {
          expect(
            yield* Effect.flip(viewer.client.Profiles.GetPublicProfile({ params: { userId } })),
          ).toEqual(new ProfileNotFound())
        }
      }),
    )
  })
})
