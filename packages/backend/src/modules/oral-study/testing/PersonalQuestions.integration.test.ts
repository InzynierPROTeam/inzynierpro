import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { otherOralExamConfiguration } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { atDay, refusalOf, studyLearner } from './StudyLearner.js'

integration('oral personal questions', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('marks, notes and lists the questions of one learner', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(2)
        const questionId = questions[0]!.id

        expect(yield* learner.mark(questionId)).toEqual({ questionId, isFavorite: true })

        yield* learner.saveNote(questionId, 'Mine')

        expect(yield* learner.details(questionId)).toMatchObject({
          isFavorite: true,
          note: { text: 'Mine' },
        })
        expect(
          (yield* learner.study.GetOralFavoriteQuestions({
            params: learner.path,
            query: { categoryId },
          })).data,
        ).toMatchObject([{ questionId }])
        expect(
          (yield* learner.study.GetOralQuestionNotes({ params: learner.path, query: {} })).data,
        ).toMatchObject([{ questionId, note: { text: 'Mine' } }])

        yield* learner.unmark(questionId)
        yield* learner.clearNote(questionId)

        expect(yield* learner.details(questionId)).toMatchObject({
          isFavorite: false,
          note: null,
        })
      }),
    )

    it.effect('starts a session of favourites, the most recently added first', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(3)

        yield* learner.mark(questions[2]!.id)
        yield* atDay(1)
        yield* learner.mark(questions[0]!.id)

        expect(yield* learner.favoritesPreview()).toMatchObject({ favoriteQuestionCount: 2 })

        const { id } = yield* learner.startFavorites()

        expect((yield* learner.questions(id, 2)).map(question => question.questionId)).toEqual([
          questions[0]!.id,
          questions[2]!.id,
        ])
      }),
    )

    it.effect('keeps the questions of another path out of reach', () =>
      Effect.gen(function* () {
        const { learner } = yield* studyLearner(1)
        const unknown = yield* studyLearner(1, otherOralExamConfiguration)

        expect(yield* refusalOf(learner.mark(unknown.questions[0]!.id))).toBe('QuestionNotFound')
      }),
    )
  })
})
