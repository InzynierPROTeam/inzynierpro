import { describe, expect, it } from '@effect/vitest'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { NewStudySession } from '../domain/session/StudySession.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import {
  createStudySession,
  refuseUnfinishedSession,
  requirePathCategory,
} from './StudySessionStart.js'

const { pathId, userId } = ApplicationFixtures

describe('StudySessionStart', () => {
  const session: NewStudySession = {
    userId,
    qualificationPathId: pathId,
    kind: regularStudySession,
    categoryId: Option.some(StudyFixtures.categoryId),
    goalVersion: UserExamGoalVersion.make(1),
    questions: [ApplicationFixtures.candidate(1), ApplicationFixtures.candidate(2)],
  }

  const storing = (stored: Array<NewStudySession>) =>
    Layer.mock(StudySessionRepository)({
      create: created =>
        Effect.sync(() => {
          stored.push(created)

          return StudyFixtures.sessionId
        }),
    })

  it.effect('stores the sheet it was given', () =>
    Effect.gen(function* () {
      const stored: Array<NewStudySession> = []

      yield* createStudySession(session, ApplicationFixtures.count(2)).pipe(
        Effect.provide(
          Layer.mergeAll(storing(stored), ApplicationFixtures.oralView(makeJournal())),
        ),
      )

      expect(stored).toEqual([session])
    }),
  )

  it.effect('refuses a sheet shorter than asked and stores nothing', () =>
    Effect.gen(function* () {
      const stored: Array<NewStudySession> = []

      const error = yield* createStudySession(session, ApplicationFixtures.count(3)).pipe(
        Effect.provide(
          Layer.mergeAll(storing(stored), ApplicationFixtures.oralView(makeJournal())),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('StaleSessionScope')
      expect(stored).toEqual([])
    }),
  )

  it.effect('names the unfinished session of the same kind and category', () =>
    Effect.gen(function* () {
      const error = yield* refuseUnfinishedSession(
        userId,
        pathId,
        regularStudySession,
        Option.some(StudyFixtures.categoryId),
      ).pipe(
        Effect.provide(
          Layer.mock(StudySessionRepository)({
            findUnfinished: () =>
              Effect.succeedSome({
                id: StudyFixtures.sessionId,
                currentPosition: SessionQuestionPosition.make(2),
              }),
          }),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('UnfinishedSessionExists')
      expect(error).toMatchObject({ sessionId: StudyFixtures.sessionId, currentPosition: 2 })
    }),
  )

  it.effect('refuses a category outside the path', () =>
    Effect.gen(function* () {
      const error = yield* requirePathCategory(
        userId,
        pathId,
        Option.some(StudyFixtures.categoryId),
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            category: () => Effect.succeedNone,
          }),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('StudyCategoryNotFound')
    }),
  )
})
