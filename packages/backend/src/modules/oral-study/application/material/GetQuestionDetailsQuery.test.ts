import { describe, expect, it } from '@effect/vitest'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { QuestionDetailsReader } from '../ports/QuestionDetailsReader.js'
import * as GetQuestionDetailsQuery from './GetQuestionDetailsQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetQuestionDetailsQuery', () => {
  const input = { userId, pathId, questionId: StudyFixtures.questionIdOf(1) }

  it.effect('answers with the details read for the study day in Warsaw', () =>
    Effect.gen(function* () {
      const days: Array<string> = []

      const details = {
        questionId: input.questionId,
        oralRevisionId: StudyFixtures.revisionIdOf(1),
        body: paragraphs('Question'),
        answer: paragraphs('Because'),
        expansion: Option.none(),
        learning: {
          hardCount: ApplicationFixtures.count(0),
          mediumCount: ApplicationFixtures.count(0),
          easyCount: ApplicationFixtures.count(0),
          hasEarlierAttempts: false,
          lastSelfAssessment: Option.none(),
          reviewAvailableAt: Option.none(),
        },
        myChamberSourceKinds: [],
        reportedChambers: [],
        officialChambers: [],
        latestExamSession: Option.none(),
        isFavorite: false,
        note: Option.none(),
      }

      yield* TestClock.setTime(DateTime.toEpochMillis(StudyFixtures.openedAt))

      const found = yield* GetQuestionDetailsQuery.execute(input).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(QuestionDetailsReader)({
              find: (_, __, ___, ____, today) =>
                Effect.sync(() => {
                  days.push(DateTime.formatIso(today.start))

                  return Option.some(details)
                }),
            }),
          ),
        ),
      )

      expect(found).toEqual(details)
      expect(days).toEqual(['2027-01-09T23:00:00.000Z'])
    }),
  )

  it.effect('refuses a question outside the path', () =>
    Effect.gen(function* () {
      const error = yield* GetQuestionDetailsQuery.execute(input).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(QuestionDetailsReader)({ find: () => Effect.succeedNone }),
          ),
        ),
        Effect.flip,
      )

      expect(error._tag).toBe('QuestionNotOnPath')
    }),
  )
})
