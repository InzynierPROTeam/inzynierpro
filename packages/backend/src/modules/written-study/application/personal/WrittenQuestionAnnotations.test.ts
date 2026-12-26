import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { WrittenQuestionAnnotations } from './WrittenQuestionAnnotations.js'

const { userId } = ApplicationFixtures

describe('WrittenQuestionAnnotations', () => {
  const annotation = { isFavorite: true, note: Option.none() }

  const annotationsOf = (
    questionIds: ReadonlyArray<ReturnType<typeof StudyFixtures.questionIdOf>>,
  ) =>
    WrittenQuestionAnnotations.use(annotations => annotations.of(userId, questionIds)).pipe(
      Effect.provide(
        WrittenQuestionAnnotations.layer.pipe(
          Layer.provide(
            Layer.mock(PersonalQuestionReader)({
              annotations: (_, ids) => Effect.succeed(new Map([[ids[0], annotation]])),
            }),
          ),
        ),
      ),
    )

  it.effect('reads the favourites and notes of the asked questions', () =>
    Effect.gen(function* () {
      const found = yield* annotationsOf([StudyFixtures.questionIdOf(1)])

      expect(found.get(StudyFixtures.questionIdOf(1))).toEqual(annotation)
    }),
  )

  it.effect('asks the database nothing for no questions', () =>
    Effect.gen(function* () {
      expect((yield* annotationsOf([])).size).toBe(0)
    }),
  )
})
