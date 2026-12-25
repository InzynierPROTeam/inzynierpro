import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { withdrawOralExamQuestion } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../application/ports/StudyMaterialReader.js'
import { atDay, studyLearner } from './StudyLearner.js'

integration('oral study progress', shared => {
  shared.layer(examRuntime)(it => {
    const roundOf = Effect.fnUntraced(function* (learner: {
      readonly userId: Parameters<StudyMaterialReader['Service']['learningRound']>[0]
      readonly pathId: Parameters<StudyMaterialReader['Service']['learningRound']>[1]
    }) {
      const studyMaterialReader = yield* StudyMaterialReader
      const { round } = yield* studyMaterialReader.learningRound(learner.userId, learner.pathId)

      return round
    })

    it.effect('covers a category, freezes the daily target and counts what covers', () =>
      Effect.gen(function* () {
        const { learner, categoryId } = yield* studyLearner(2)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assess(id, 1)

        expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 1 })
        expect(yield* learner.preview({ categoryId })).toMatchObject({
          category: { completedQuestionCount: 1 },
        })
        expect(yield* learner.categories()).toContainEqual(
          expect.objectContaining({ id: categoryId, completedQuestionCount: 1 }),
        )
      }),
    )

    it.effect('grants a round completed by a withdrawal with the next regular answer', () =>
      Effect.gen(function* () {
        const { learner, categoryId, pathId } = yield* studyLearner(2)

        yield* learner.coverOthers(categoryId)

        const { id } = yield* learner.start(categoryId)
        const [, second] = yield* learner.questions(id, 2)
        const owner = { userId: learner.userId, pathId }

        yield* learner.assess(id, 1)
        yield* withdrawOralExamQuestion(second!.oralRevisionId)
        yield* learner.end(id)

        expect(yield* roundOf(owner)).toBe(1)

        yield* atDay(1)

        const next = yield* learner.start(categoryId)

        yield* learner.assess(next.id, 1)

        expect(yield* roundOf(owner)).toBe(2)
      }),
    )
  })
})
