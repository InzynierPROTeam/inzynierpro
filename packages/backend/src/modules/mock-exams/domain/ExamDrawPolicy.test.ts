import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamSectionPosition,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Schema } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamDrawPolicy from './ExamDrawPolicy.js'
import { MockExamUnavailable } from './MockExamErrors.js'

const Size = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 8 }))

const Section = Schema.Struct({ drawn: Size, spare: Size })

const candidatesOf = (sections: ReadonlyArray<{ readonly eligible: number }>) =>
  sections.flatMap(({ eligible }, section) =>
    Array.from({ length: eligible }, (_, index) => ({
      section: ExamSectionPosition.make(section + 1),
      questionId: WrittenQuestionId.make(AttemptFixtures.uuid(section * 100 + index)),
      questionRevisionId: QuestionRevisionId.make(
        AttemptFixtures.uuid(1000 + section * 100 + index),
      ),
    })),
  )

const sectionsDrawing = (counts: ReadonlyArray<number>) =>
  counts.map((count, index) => ({
    position: ExamSectionPosition.make(index + 1),
    questionCount: QuestionCount.make(count),
  }))

describe('ExamDrawPolicy', () => {
  it.effect.prop(
    'takes each section count from its own candidates without repeating one',
    [Schema.Array(Section)],
    ([sections]) =>
      Effect.gen(function* () {
        const candidates = candidatesOf(
          sections.map(({ drawn, spare }) => ({ eligible: drawn + spare })),
        )

        const taken = yield* ExamDrawPolicy.takeFromSections(
          sectionsDrawing(sections.map(({ drawn }) => drawn)),
          candidates.toReversed(),
        )

        expect(
          sections.map((_, index) => taken.filter(({ section }) => section === index + 1).length),
        ).toEqual(sections.map(({ drawn }) => drawn))
        expect(new Set(taken.map(({ questionId }) => questionId)).size).toBe(taken.length)
      }),
  )

  it.effect('takes the first eligible candidates of each section in the shuffled order', () =>
    Effect.gen(function* () {
      const [first, second, third, fourth, fifth] = candidatesOf([{ eligible: 3 }, { eligible: 2 }])

      const taken = yield* ExamDrawPolicy.takeFromSections(sectionsDrawing([2, 1]), [
        fifth!,
        third!,
        first!,
        fourth!,
        second!,
      ])

      expect(taken).toEqual([third, first, fifth])
    }),
  )

  it.effect('refuses the draw when a section has too few eligible questions', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ExamDrawPolicy.takeFromSections(
          sectionsDrawing([2, 3]),
          candidatesOf([{ eligible: 4 }, { eligible: 2 }]),
        ),
      )

      expect(failure).toEqual(new MockExamUnavailable({ reason: tooFewExamQuestions }))
    }),
  )
})
