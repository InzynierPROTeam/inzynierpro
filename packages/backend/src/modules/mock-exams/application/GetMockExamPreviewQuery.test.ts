import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
  noExamBlueprint,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import * as GetMockExamPreviewQuery from './GetMockExamPreviewQuery.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const { userId, pathId } = AttemptFixtures.attemptKey

const preview = GetMockExamPreviewQuery.execute({ userId, pathId })

const blueprint = {
  id: ExamBlueprintId.make(AttemptFixtures.uuid(4)),
  version: firstExamBlueprintVersion,
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(3),
  sections: [1, 2].map(position => ({
    position: ExamSectionPosition.make(position),
    name: ExamSectionName.make(`Section ${position}`),
    questionCount: QuestionCount.make(2),
    documents: [],
  })),
}

const unfinished = Option.some(AttemptFixtures.summaryOf(AttemptFixtures.inProgress))

const attempts = Layer.mock(MockExamAttemptReader)({
  unfinished: () => Effect.succeed(unfinished),
})

const availableIn = (counts: ReadonlyArray<number>) =>
  Layer.mergeAll(
    LearnerPathFixtures.assignedPath(),
    attempts,
    Layer.mock(ExamBlueprintReader)({
      assignedTo: () => Effect.succeedSome(blueprint),
      availability: () =>
        Effect.succeed(
          counts.map((count, index) => ({
            position: ExamSectionPosition.make(index + 1),
            availableQuestionCount: QuestionCount.make(count),
          })),
        ),
    }),
  )

describe('GetMockExamPreviewQuery', () => {
  it.effect.each([
    { offered: 'offers the exam', counts: [2, 5], reason: Option.none() },
    { offered: 'withholds it', counts: [2], reason: Option.some(tooFewExamQuestions) },
  ])('$offered with $counts questions per section', ({ counts, reason }) =>
    Effect.gen(function* () {
      const shown = yield* preview

      expect(shown).toEqual({
        qualificationPathId: pathId,
        blueprint: Option.some({
          ...blueprint,
          sections: blueprint.sections.map((section, index) => ({
            ...section,
            availableQuestionCount: counts[index] ?? 0,
          })),
        }),
        unavailableReason: reason,
        unfinishedAttempt: unfinished,
      })
    }).pipe(Effect.provide(availableIn(counts))),
  )

  it.effect('still shows the unfinished attempt of a path left without a blueprint', () =>
    Effect.gen(function* () {
      expect(yield* preview).toEqual({
        qualificationPathId: pathId,
        blueprint: Option.none(),
        unavailableReason: Option.some(noExamBlueprint),
        unfinishedAttempt: unfinished,
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          LearnerPathFixtures.assignedPath(),
          attempts,
          Layer.mock(ExamBlueprintReader)({ assignedTo: () => Effect.succeedNone }),
        ),
      ),
    ),
  )

  it.effect('shows nothing to a learner without access to the path', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(preview)).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          LearnerPathFixtures.unassignedPath,
          Layer.mock(MockExamAttemptReader)({}),
          Layer.mock(ExamBlueprintReader)({}),
        ),
      ),
    ),
  )
})
