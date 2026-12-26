import { describe, expect, it } from '@effect/vitest'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Layer, Option, Random } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { NewStudySession } from '../domain/session/StudySession.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudySessionRepository } from './ports/StudySessionRepository.js'
import {
  createStudySession,
  refuseUnfinishedSession,
  requirePathDocument,
} from './StudySessionStart.js'

const { pathId, userId } = ApplicationFixtures

describe('StudySessionStart', () => {
  const session: NewStudySession = {
    userId,
    qualificationPathId: pathId,
    kind: regularStudySession,
    documentId: Option.some(StudyFixtures.documentId),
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

  it.effect('stores every question with the same options in a shuffled order', () =>
    Effect.gen(function* () {
      const stored: Array<NewStudySession> = []

      yield* createStudySession(session, ApplicationFixtures.count(2)).pipe(
        Effect.provide(
          Layer.mergeAll(storing(stored), ApplicationFixtures.writtenView(makeJournal())),
        ),
        Random.withSeed('order'),
      )

      const options = stored.flatMap(({ questions }) =>
        questions.map(({ answerIds }) => answerIds.toSorted((a, b) => a.localeCompare(b))),
      )

      expect(options).toEqual(session.questions.map(({ answerIds }) => answerIds))
    }),
  )

  it.effect('refuses a sheet shorter than asked and stores nothing', () =>
    Effect.gen(function* () {
      const stored: Array<NewStudySession> = []

      const error = yield* createStudySession(session, ApplicationFixtures.count(3)).pipe(
        Effect.provide(
          Layer.mergeAll(storing(stored), ApplicationFixtures.writtenView(makeJournal())),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('StaleSessionScope')
      expect(stored).toEqual([])
    }),
  )

  it.effect('names the unfinished session of the same kind and document', () =>
    Effect.gen(function* () {
      const error = yield* refuseUnfinishedSession(
        userId,
        pathId,
        regularStudySession,
        Option.some(StudyFixtures.documentId),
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

  it.effect('refuses a document outside the path', () =>
    Effect.gen(function* () {
      const error = yield* requirePathDocument(
        userId,
        pathId,
        Option.some(StudyFixtures.documentId),
      ).pipe(
        Effect.provide(Layer.mock(StudyMaterialReader)({ pathDocument: () => Effect.succeedNone })),
        Effect.flip,
      )

      expect(error._tag).toBe('StudyDocumentNotFound')
    }),
  )
})
