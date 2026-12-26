import { describe, expect, it } from '@effect/vitest'
import {
  continueStudyNextStep,
  favoritesStudySession,
  regularStudySession,
  reviewNextStep,
  reviewStudySession,
  startStudyNextStep,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import type { StudySession } from '../../domain/session/StudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { ReviewQueueReader } from '../ports/ReviewQueueReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudySessionReader } from '../ports/StudySessionReader.js'
import * as GetSessionNextStepQuery from './GetSessionNextStepQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionNextStepQuery', () => {
  const run = ({
    session,
    due = () => 0,
    unfinished = Option.none(),
  }: {
    readonly session: Option.Option<StudySession>
    readonly due?: (inDocument: boolean) => number
    readonly unfinished?: Option.Option<StudySession>
  }) =>
    GetSessionNextStepQuery.execute({ userId, pathId, sessionId: StudyFixtures.sessionId }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          Layer.mock(StudySessionReader)({
            find: () => Effect.succeed(session),
            latestUnfinished: () => Effect.succeed(unfinished),
            latest: () => Effect.succeedSome(ApplicationFixtures.storedSession()),
          }),
          Layer.mock(ReviewQueueReader)({
            queue: (_, __, documentId) =>
              Effect.succeed({
                dueCount: ApplicationFixtures.count(due(Option.isSome(documentId))),
                nextDueAt: Option.none(),
              }),
          }),
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            nextDocument: () => Effect.succeedSome(ApplicationFixtures.documentPool()),
          }),
        ),
      ),
    )

  const regular = ApplicationFixtures.storedSession({ kind: regularStudySession })

  it.effect('has no next step for a session the learner does not have', () =>
    Effect.gen(function* () {
      expect(yield* run({ session: Option.none() })).toEqual(Option.none())
    }),
  )

  it.effect('suggests the reviews left in the reviewed document', () =>
    Effect.gen(function* () {
      const step = yield* run({
        session: Option.some(ApplicationFixtures.storedSession({ kind: reviewStudySession })),
        due: inDocument => (inDocument ? 3 : 9),
      })

      expect(Option.getOrThrow(step)).toMatchObject({
        type: reviewNextStep,
        document: Option.some({ id: StudyFixtures.documentId }),
        dueCount: 3,
      })
    }),
  )

  it.effect('suggests reviews of the whole path once enough have piled up', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), due: () => 25 })

      expect(Option.getOrThrow(step)).toMatchObject({
        type: reviewNextStep,
        document: Option.none(),
        dueCount: 25,
      })
    }),
  )

  it.effect('keeps a smaller pile of reviews for later', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), due: () => 24 })

      expect(Option.getOrThrow(step).type).toBe(startStudyNextStep)
    }),
  )

  it.effect('continues the unfinished study session', () =>
    Effect.gen(function* () {
      const step = yield* run({ session: Option.some(regular), unfinished: Option.some(regular) })

      expect(Option.getOrThrow(step)).toEqual({ type: continueStudyNextStep, session: regular })
    }),
  )

  const finished: ReadonlyArray<StudySessionKind> = [regularStudySession, favoritesStudySession]

  it.effect.each(finished)('starts the next document after a %s session', kind =>
    Effect.gen(function* () {
      const step = yield* run({
        session: Option.some(ApplicationFixtures.storedSession({ kind })),
      })

      expect(Option.getOrThrow(step).type).toBe(startStudyNextStep)
    }),
  )
})
