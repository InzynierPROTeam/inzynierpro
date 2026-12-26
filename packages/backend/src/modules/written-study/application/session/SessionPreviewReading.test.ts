import { describe, expect, it } from '@effect/vitest'
import { coveredQuestions, uncoveredQuestions } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { readSessionPreview } from './SessionPreviewReading.js'

const { pathId, userId } = ApplicationFixtures

describe('SessionPreviewReading', () => {
  it.effect('offers the uncovered questions of the asked document', () =>
    Effect.gen(function* () {
      const preview = yield* readSessionPreview(
        userId,
        pathId,
        Option.some(StudyFixtures.documentId),
        Option.none(),
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            document: () => Effect.succeedSome(ApplicationFixtures.documentPool(40, 10)),
          }),
        ),
      )

      expect(Option.getOrThrow(preview)).toMatchObject({
        qualificationPathId: pathId,
        questionSelection: uncoveredQuestions,
        availableQuestionCount: 30,
        settings: { defaultQuestionCount: 30, canChangeQuestionCount: true },
      })
    }),
  )

  it.effect('repeats a covered document', () =>
    Effect.gen(function* () {
      const preview = yield* readSessionPreview(
        userId,
        pathId,
        Option.some(StudyFixtures.documentId),
        Option.none(),
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            document: () => Effect.succeedSome(ApplicationFixtures.documentPool(4, 4)),
          }),
        ),
      )

      expect(Option.getOrThrow(preview)).toMatchObject({
        questionSelection: coveredQuestions,
        availableQuestionCount: ApplicationFixtures.count(4),
      })
    }),
  )

  it.effect('moves past the start document when the round has just completed', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const preview = yield* readSessionPreview(
        userId,
        pathId,
        Option.none(),
        Option.some(StudyFixtures.documentId),
      ).pipe(
        Effect.provide(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress(4, 4)),
            nextDocument: (_, __, continuation) =>
              Effect.sync(() => {
                asked.push(continuation)

                return Option.none()
              }),
          }),
        ),
      )

      expect(Option.isNone(preview)).toBe(true)
      expect(asked).toEqual([
        {
          round: 2,
          fromDocumentId: Option.some(StudyFixtures.documentId),
          skipsStartDocument: true,
        },
      ])
    }),
  )
})
