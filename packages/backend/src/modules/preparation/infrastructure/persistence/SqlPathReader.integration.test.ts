import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PathReader } from '../../application/ports/PathReader.js'
import * as Learners from '../../testing/Learners.js'
import * as SqlPathReader from './SqlPathReader.js'

integration('SqlPathReader', shared => {
  shared.layer(onTestDatabase(SqlPathReader.layer))(it => {
    it.effect('reads the paths of one learner, latest update first, archived ones apart', () =>
      Effect.gen(function* () {
        const pathReader = yield* PathReader
        const learner = yield* Learners.onboardedLearner()
        const other = yield* Learners.onboardedLearner(Learners.configuration(2))
        const { userId, pathId } = learner

        const { qualificationPathId: second } =
          yield* learner.client.Preparation.CompleteOnboarding({
            payload: Learners.configuration(3),
          })

        yield* learner.client.Preparation.ArchivePath({ params: learner.params })

        const first = yield* pathReader.page(userId, { limit: PageLimit.make(1) })

        const rest = yield* pathReader.page(userId, {
          limit: PageLimit.make(1),
          cursor: first.meta.hasMore ? first.meta.nextCursor : undefined,
        })

        const active = yield* pathReader.active(userId)
        const found = yield* pathReader.find(userId, pathId)

        expect([...first.data, ...rest.data].map(path => path.id)).toEqual([pathId, second])
        expect(active.map(path => path.id)).toEqual([second])
        expect(yield* pathReader.count(userId)).toBe(2)
        expect(Option.map(found, path => [path.archived, path.goal.version])).toEqual(
          Option.some([true, 1]),
        )
        expect(yield* pathReader.find(userId, other.pathId)).toEqual(Option.none())
      }),
    )

    it.effect('continues the active learners of a path after the last one read', () =>
      Effect.gen(function* () {
        const pathReader = yield* PathReader
        const payload = Learners.configuration(3, 2)

        const learners = [
          yield* Learners.onboardedLearner(payload),
          yield* Learners.onboardedLearner(payload),
          yield* Learners.onboardedLearner(payload),
        ].toSorted((left, right) => left.userId.localeCompare(right.userId))

        const [first, second, archived] = learners

        yield* archived!.client.Preparation.ArchivePath({ params: archived!.params })

        const ids = learners.map(learner => learner.userId)

        const rest = yield* pathReader.activeLearners(
          first!.pathId,
          Option.some(first!.userId),
          100_000,
        )

        const read = rest.map(learner => learner.userId).filter(userId => ids.includes(userId))

        expect(read).toEqual([second!.userId])
      }),
    )

    it.effect('reads once each learner whose current goal is the session', () =>
      Effect.gen(function* () {
        const pathReader = yield* PathReader
        const sessionId = yield* Learners.addLaterSession
        const payload = { ...Learners.configuration(), examSessionId: sessionId }

        const twoPaths = yield* Learners.onboardedLearner(payload)

        yield* twoPaths.client.Preparation.CompleteOnboarding({
          payload: { ...Learners.configuration(2), examSessionId: sessionId },
        })

        const archived = yield* Learners.onboardedLearner(payload)

        yield* archived.client.Preparation.ArchivePath({ params: archived.params })

        const moved = yield* Learners.onboardedLearner(payload)

        yield* moved.client.Preparation.ChangeGoal({
          params: moved.params,
          payload: {
            examSessionId: Learners.seededSession,
            oralExamDate: null,
            expectedVersion: Learners.firstGoalVersion,
          },
        })

        const learners = yield* pathReader.sessionLearners(sessionId, Option.none(), 10)

        expect(learners).toEqual([
          { userId: twoPaths.userId, qualificationPathId: twoPaths.pathId },
        ])
        expect(
          yield* pathReader.sessionLearners(sessionId, Option.some(twoPaths.userId), 10),
        ).toEqual([])
      }),
    )

    it.effect('pages the goals of a path from the newest', () =>
      Effect.gen(function* () {
        const pathReader = yield* PathReader

        const { userId, pathId, client, params } = yield* Learners.onboardedLearner({
          ...Learners.configuration(),
          accessScope: 'written',
        })

        yield* client.Preparation.ExtendPath({ params })
        yield* client.Preparation.CompleteOnboarding({ payload: Learners.configuration(2) })

        const history = yield* pathReader.goalHistory(userId, pathId, { limit: PageLimit.make(10) })

        expect(history.data.map(goal => [goal.version, goal.accessScopeAtChange])).toEqual([
          [2, 'both'],
          [1, 'written'],
        ])
        expect(yield* pathReader.findGoal(userId, pathId, Learners.firstGoalVersion)).toEqual(
          Option.fromNullishOr(history.data[1]),
        )
      }),
    )
  })
})
