import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { AssignmentRepository } from '../../application/ports/AssignmentRepository.js'
import { PathReader } from '../../application/ports/PathReader.js'
import * as Learners from '../../testing/Learners.js'
import * as SqlAssignmentRepository from './SqlAssignmentRepository.js'
import * as SqlPathReader from './SqlPathReader.js'

const architects = DistrictChamberId.make('51000000-0000-7000-8000-000000000023')

const goal = {
  version: UserExamGoalVersion.make(2),
  examSessionId: Learners.seededSession,
  accessScopeAtChange: 'both' as const,
  oralExamDate: Option.none(),
}

const neighbours = Effect.gen(function* () {
  const target = yield* Learners.onboardedLearner()
  const other = yield* Learners.onboardedLearner()

  const { qualificationPathId: secondPathId } = yield* target.client.Preparation.CompleteOnboarding(
    { payload: Learners.configuration(2) },
  )

  const state = (userId: typeof target.userId, pathId: typeof target.pathId) =>
    PathReader.use(reader => reader.find(userId, pathId)).pipe(Effect.map(Option.getOrUndefined))

  const untouched = Effect.all([
    state(target.userId, secondPathId),
    state(other.userId, other.pathId),
  ])

  return { target, other, secondPathId, state, untouched }
})

integration('SqlAssignmentRepository', shared => {
  shared.layer(onTestDatabase(Layer.merge(SqlAssignmentRepository.layer, SqlPathReader.layer)))(
    it => {
      it.effect('changes only the assignment it names', () =>
        Effect.gen(function* () {
          const assignmentRepository = yield* AssignmentRepository
          const { target, state, untouched } = yield* neighbours
          const { userId, pathId } = target
          const before = yield* untouched

          yield* assignmentRepository.setAccessScope(userId, pathId, 'written')
          yield* assignmentRepository.archive(userId, pathId, yield* DateTime.now)

          expect(yield* state(userId, pathId)).toMatchObject({
            accessScope: 'written',
            archived: true,
            version: 3,
          })

          yield* assignmentRepository.restore(userId, pathId)
          yield* assignmentRepository.addGoal(userId, pathId, goal)

          expect(yield* assignmentRepository.advanceVersion(userId, pathId)).toBe(5)
          expect(yield* state(userId, pathId)).toMatchObject({
            archived: false,
            goal: { version: 2 },
          })
          expect(yield* untouched).toEqual(before)
        }),
      )

      it.effect('forgets every assignment of one account', () =>
        Effect.gen(function* () {
          const assignmentRepository = yield* AssignmentRepository
          const { target, other, secondPathId, state } = yield* neighbours

          expect(yield* assignmentRepository.lockAll(target.userId)).toEqual(
            [target.pathId, secondPathId].toSorted(),
          )
          yield* assignmentRepository.deleteAccount(target.userId)

          expect(yield* state(target.userId, target.pathId)).toBeUndefined()
          expect(yield* state(target.userId, secondPathId)).toBeUndefined()
          expect(yield* state(other.userId, other.pathId)).toBeDefined()
        }),
      )

      it.effect('refuses a session or chamber outside the general chamber of the path', () =>
        Effect.gen(function* () {
          const assignmentRepository = yield* AssignmentRepository
          const { userId, pathId } = yield* Learners.onboardedLearner()

          const session = yield* Effect.flip(
            assignmentRepository.addGoal(userId, pathId, {
              ...goal,
              examSessionId: Learners.architectsSession,
            }),
          )

          const chamber = yield* Effect.flip(
            assignmentRepository.setDistrictChamber(userId, pathId, Option.some(architects)),
          )

          expect([session._tag, chamber._tag]).toEqual([
            'InfrastructureError',
            'InfrastructureError',
          ])
        }),
      )

      it.effect.each(['lockForShare', 'lockForUpdate'] as const)(
        'makes an update lock wait for %s',
        lock =>
          Effect.gen(function* () {
            const assignmentRepository = yield* AssignmentRepository
            const { userId, pathId } = yield* Learners.onboardedLearner()

            const answers = yield* overlap(
              assignmentRepository[lock](userId, pathId),
              assignmentRepository.lockForUpdate(userId, pathId),
            )

            expect(answers).toEqual([undefined, undefined])
          }),
      )
    },
  )
})
