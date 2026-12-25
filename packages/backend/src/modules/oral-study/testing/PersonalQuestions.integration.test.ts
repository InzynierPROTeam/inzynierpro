import { expect } from '@effect/vitest'
import { cosmeticChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  otherOralExamConfiguration,
  publishOralExamRevision,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { atDay, learnerOn, refusalOf, studyLearner } from './StudyLearner.js'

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

    it.effect('shows the marks and the note of a question to their author only', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(1)
        const reader = yield* learnerOn(pathId)
        const questionId = questions[0]!.id

        yield* learner.mark(questionId)
        yield* learner.saveNote(questionId, 'Private')

        const { id } = yield* reader.start(categoryId)
        const inCategory = { params: { ...reader.path, categoryId }, query: {} }
        const unmarked = { isFavorite: false, note: null }

        expect(yield* reader.details(questionId)).toMatchObject(unmarked)
        expect(yield* reader.question(id, 1)).toMatchObject(unmarked)
        expect((yield* reader.study.GetOralCategoryQuestions(inCategory)).data).toMatchObject([
          { questionId, isFavorite: false, hasNote: false },
        ])

        yield* reader.mark(questionId)

        expect(
          (yield* reader.study.GetOralFavoriteQuestions({ params: reader.path, query: {} })).data,
        ).toMatchObject([{ questionId, hasNote: false }])

        yield* reader.unmark(questionId)
        yield* reader.saveNote(questionId, 'Theirs')

        expect(
          (yield* reader.study.GetOralQuestionNotes({ params: reader.path, query: {} })).data,
        ).toMatchObject([{ questionId, isFavorite: false, note: { text: 'Theirs' } }])
        expect(yield* learner.details(questionId)).toMatchObject({ note: { text: 'Private' } })
      }),
    )

    it.effect('dates a note against the wording only across a substantive revision', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(1)
        const questionId = questions[0]!.id

        yield* learner.saveNote(questionId, 'First')

        const { id } = yield* learner.start(categoryId)
        const list = { params: learner.path, query: {} }

        const wording = Effect.fnUntraced(function* () {
          const notes = yield* learner.study.GetOralQuestionNotes(list)

          return [
            (yield* learner.details(questionId))!.note!.refersToEarlierWording,
            (yield* learner.question(id, 1))!.note!.refersToEarlierWording,
            notes.data[0]!.note.refersToEarlierWording,
          ]
        })

        yield* publishOralExamRevision(questionId, cosmeticChange)

        expect(yield* wording()).toEqual([false, false, false])

        yield* publishOralExamRevision(questionId)

        expect(yield* wording()).toEqual([true, true, true])

        yield* learner.saveNote(questionId, 'Second')

        expect(yield* wording()).toEqual([false, false, false])
      }),
    )

    it.effect('lists notes last edited first and keeps those of withdrawn questions', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(2)
        const [older, newer] = questions

        const notes = Effect.map(
          learner.study.GetOralQuestionNotes({ params: learner.path, query: {} }),
          page => page.data.map(({ questionId, isWithdrawn }) => [questionId, isWithdrawn]),
        )

        yield* learner.saveNote(older!.id, 'Older')
        yield* learner.saveNote(newer!.id, 'Newer')

        expect(yield* notes).toEqual([
          [newer!.id, false],
          [older!.id, false],
        ])

        yield* learner.saveNote(older!.id, 'Edited')
        yield* withdrawOralExamQuestion(newer!.revisionId)

        expect(yield* notes).toEqual([
          [older!.id, false],
          [newer!.id, true],
        ])
      }),
    )

    it.effect('keeps a session of one category’s favourites apart from the path one', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(1)

        yield* learner.mark(questions[0]!.id)

        const inCategory = yield* learner.startFavorites(categoryId)
        const onPath = yield* learner.startFavorites()

        expect(onPath.id).not.toBe(inCategory.id)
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
