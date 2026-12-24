import { describe, expect } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { Effect, Layer } from 'effect'
import * as Identity from '~backend/modules/identity/layers.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as Learners from './Learners.js'

const engineers = DistrictChamberId.make('51000000-0000-7000-8000-000000000007')
const architects = DistrictChamberId.make('51000000-0000-7000-8000-000000000023')

const database = onTestDatabase(
  Layer.merge(Identity.services, Qualifications.adapters).pipe(
    Layer.provideMerge(Identity.adapters),
  ),
)

const holdingAccount = <A, E, R>(
  learner: { readonly userId: Parameters<typeof UserLocks.Service.lockUser>[0] },
  requests: Effect.Effect<A, E, R>,
  waiters = 1,
) =>
  overlap(
    UserLocks.use(userLocks => userLocks.lockUser(learner.userId)),
    requests,
    { waiters },
  ).pipe(Effect.map(([, answers]) => answers))

const outcome = <A, E extends { readonly _tag: string }, R>(request: Effect.Effect<A, E, R>) =>
  request.pipe(
    Effect.as('done'),
    Effect.catch(error => Effect.succeed(error._tag)),
  )

integration('learner paths', shared => {
  shared.layer(database)(it => {
    describe('onboarding', () => {
      it.effect('assigns the path once, with its first goal', () =>
        Effect.gen(function* () {
          const { client, params } = yield* Learners.onboardedLearner()

          const repeated = yield* client.Preparation.CompleteOnboarding({
            payload: Learners.configuration(),
          })

          const paths = yield* client.Preparation.GetPaths({ query: {} })
          const history = yield* client.Preparation.GetGoalHistory({ params, query: {} })

          expect(repeated.existing).toBe(true)
          expect(paths.data).toMatchObject([
            { id: params.qualificationPathId, version: 1, districtChamber: null },
          ])
          expect(history.data).toMatchObject([{ version: 1, accessScope: 'both' }])
        }),
      )

      it.effect('refuses a session of another general chamber and assigns nothing', () =>
        Effect.gen(function* () {
          const { client } = yield* signedInVisitor

          const refused = yield* outcome(
            client.Preparation.CompleteOnboarding({
              payload: { ...Learners.configuration(), examSessionId: Learners.architectsSession },
            }),
          )

          expect(refused).toBe('InvalidPathConfiguration')
          expect((yield* client.Preparation.GetPaths({ query: {} })).data).toEqual([])
        }),
      )

      it.effect('holds the limit for simultaneous additions, counting archived paths', () =>
        Effect.gen(function* () {
          const learner = yield* Learners.onboardedLearner()
          const { client, params } = learner

          const add = ([kind, scope]: readonly [number, number]) =>
            outcome(
              client.Preparation.CompleteOnboarding({
                payload: Learners.configuration(kind, scope),
              }),
            )

          yield* client.Preparation.ArchivePath({ params })
          yield* Effect.forEach(
            [
              [1, 2],
              [2, 1],
              [2, 2],
            ] as const,
            add,
          )

          const answers = yield* holdingAccount(
            learner,
            Effect.forEach(
              [
                [3, 1],
                [3, 2],
              ] as const,
              add,
              { concurrency: 'unbounded' },
            ),
            2,
          )

          const paths = yield* client.Preparation.GetPaths({ query: {} })

          expect(answers.toSorted()).toEqual(['PathLimitReached', 'done'])
          expect(paths.data).toHaveLength(maxUserQualificationPaths)
        }),
      )
    })

    describe('archive, restore and extension', () => {
      it.effect('advances the version once for each change and keeps a repeat as it is', () =>
        Effect.gen(function* () {
          const { client, params } = yield* Learners.onboardedLearner({
            ...Learners.configuration(),
            accessScope: 'oral',
          })

          const version = client.Preparation.GetPath({ params }).pipe(
            Effect.map(({ path }) => [path?.version, path?.archived, path?.accessScope]),
          )

          yield* client.Preparation.ExtendPath({ params })
          yield* client.Preparation.ExtendPath({ params })
          expect(yield* version).toEqual([2, false, 'both'])

          yield* client.Preparation.ArchivePath({ params })
          yield* client.Preparation.ArchivePath({ params })
          expect(yield* version).toEqual([3, true, 'both'])
          expect(yield* outcome(client.Preparation.GetGoalHistory({ params, query: {} }))).toBe(
            'PathAccessDenied',
          )

          yield* client.Preparation.RestorePath({ params })
          expect(yield* version).toEqual([4, false, 'both'])

          const history = yield* client.Preparation.GetGoalHistory({ params, query: {} })

          expect(history.data.map(goal => goal.accessScope)).toEqual(['both', 'oral'])
        }),
      )
    })

    describe('district chamber', () => {
      it.effect('keeps a chamber of the general chamber of the path only', () =>
        Effect.gen(function* () {
          const { client, params } = yield* Learners.onboardedLearner()

          const choose = (districtChamberId: DistrictChamberId | null) =>
            outcome(
              client.Preparation.SetDistrictChamber({ params, payload: { districtChamberId } }),
            )

          const chosen = client.Preparation.GetPath({ params }).pipe(
            Effect.map(({ path }) => [path?.districtChamber?.id ?? null, path?.version]),
          )

          expect([yield* choose(engineers), yield* choose(engineers)]).toEqual(['done', 'done'])
          expect(yield* choose(architects)).toBe('InvalidPathConfiguration')
          expect(yield* chosen).toEqual([engineers, 2])

          yield* choose(null)
          expect(yield* chosen).toEqual([null, 3])
        }),
      )
    })

    describe('goal', () => {
      it.effect('drops the oral date of the previous session and pages the history', () =>
        Effect.gen(function* () {
          const oralExamDate = UtcIsoDateTime.make('2027-06-10T09:00:00.000Z')

          const { client, params } = yield* Learners.onboardedLearner({
            ...Learners.configuration(),
            oralExamDate,
          })

          const examSessionId = yield* Learners.addLaterSession

          yield* client.Preparation.ChangeGoal({
            params,
            payload: { examSessionId, oralExamDate, expectedVersion: Learners.firstGoalVersion },
          })

          const latest = yield* client.Preparation.GetGoalHistory({
            params,
            query: { limit: Learners.onePerPage },
          })

          const earlier = yield* client.Preparation.GetGoalHistory({
            params,
            query: { limit: Learners.onePerPage, cursor: latest.meta.nextCursor },
          })

          expect(latest.data).toMatchObject([{ version: 2, examSessionId, oralExamDate: null }])
          expect(earlier.data).toMatchObject([{ version: 1, oralExamDate }])
        }),
      )

      it.effect('lets one of two simultaneous changes from the same version through', () =>
        Effect.gen(function* () {
          const learner = yield* Learners.onboardedLearner()
          const { client, params } = learner

          const change = (date: string) =>
            outcome(
              client.Preparation.ChangeGoal({
                params,
                payload: {
                  examSessionId: Learners.seededSession,
                  oralExamDate: UtcIsoDateTime.make(date),
                  expectedVersion: Learners.firstGoalVersion,
                },
              }),
            )

          const answers = yield* holdingAccount(
            learner,
            Effect.forEach(['2027-06-10T09:00:00.000Z', '2027-06-11T09:00:00.000Z'], change, {
              concurrency: 'unbounded',
            }),
            2,
          )

          expect(answers.toSorted()).toEqual(['GoalConflict', 'done'])
        }),
      )
    })
  })
})
