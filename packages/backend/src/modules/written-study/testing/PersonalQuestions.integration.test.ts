import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect } from 'effect'
import {
  addExamQuestion,
  examRuntime,
  publishExamRevision,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as MarkFavoriteCommand from '../application/personal/MarkFavoriteCommand.js'
import * as StudyLearner from './StudyLearner.js'

const { studyLearner, learnerOn, material, refusalOf } = StudyLearner

const two = PageLimit.make(2)

const listed = <A extends { readonly questionId: string }>(page: {
  readonly data: ReadonlyArray<A>
}) => page.data.map(({ questionId }) => questionId)

const markAll = Effect.fnUntraced(function* (
  fixture: Effect.Success<ReturnType<typeof studyLearner>>,
) {
  yield* Effect.forEach(fixture.questions, ({ id }) => fixture.learner.mark(id))
})

const favoritesOf = (
  { learner }: Effect.Success<ReturnType<typeof studyLearner>>,
  query: Parameters<typeof learner.study.GetFavoriteQuestions>[0]['query'] = {},
) => learner.study.GetFavoriteQuestions({ params: learner.path, query })

const notesOf = (
  { learner }: Effect.Success<ReturnType<typeof studyLearner>>,
  query: Parameters<typeof learner.study.GetQuestionNotes>[0]['query'] = {},
) => learner.study.GetQuestionNotes({ params: learner.path, query })

const questionsOf = (
  { learner, documentId }: Effect.Success<ReturnType<typeof studyLearner>>,
  query: Parameters<typeof learner.study.GetDocumentQuestions>[0]['query'] = {},
) =>
  learner.study.GetDocumentQuestions({
    params: { ...learner.path, documentId },
    query,
  })

integration('favourite questions and notes', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('marks and unmarks idempotently and shows the mark on the question', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(1)
        const [question] = questions

        const marked = { questionId: question!.id, isFavorite: true }

        expect(yield* learner.mark(question!.id)).toEqual(marked)
        expect(yield* learner.mark(question!.id)).toEqual(marked)
        expect(yield* learner.details(question!.id)).toMatchObject({ isFavorite: true })

        const session = yield* learner.start(documentId)

        expect(yield* learner.question(session.id, 1)).toMatchObject({ isFavorite: true })

        const unmarked = { questionId: question!.id, isFavorite: false }

        expect(yield* learner.unmark(question!.id)).toEqual(unmarked)
        expect(yield* learner.unmark(question!.id)).toEqual(unmarked)
      }),
    )

    it.effect('keeps marks and notes per learner and shares them between paths', () =>
      Effect.gen(function* () {
        const { learner, pathId, questions } = yield* studyLearner(1)
        const stranger = yield* learnerOn(pathId)
        const [question] = questions

        yield* learner.mark(question!.id)
        yield* learner.saveNote(question!.id, 'Mine')

        expect(yield* stranger.details(question!.id)).toMatchObject({
          isFavorite: false,
          note: null,
        })

        const elsewhere = yield* material(1, StudyLearner.otherPathConfiguration)

        expect(
          yield* Effect.all([
            refusalOf(learner.mark(elsewhere.questions[0]!.id)),
            refusalOf(learner.saveNote(elsewhere.questions[0]!.id, 'No')),
          ]),
        ).toEqual(['QuestionNotFound', 'QuestionNotFound'])
        expect(yield* learner.unmark(elsewhere.questions[0]!.id)).toMatchObject({
          isFavorite: false,
        })
        expect(yield* learner.clearNote(elsewhere.questions[0]!.id)).toMatchObject({ note: null })
      }),
    )

    it.effect('creates no favourites session without an offered favourite', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(1)

        const start = learner.study.StartFavoritesSession({
          params: learner.path,
          payload: { questionCount: QuestionCount.make(1) },
        })

        expect(yield* learner.favoritesPreview()).toMatchObject({
          favoriteQuestionCount: 0,
          settings: null,
        })
        expect(yield* refusalOf(start)).toBe('StaleSessionPreview')

        yield* learner.mark(questions[0]!.id)
        yield* withdrawExamQuestion(questions[0]!.revisionId)

        expect(yield* learner.favoritesPreview()).toMatchObject({ favoriteQuestionCount: 0 })
      }),
    )

    it.effect('takes the most recently marked favourites first, also when asked for fewer', () =>
      Effect.gen(function* () {
        const { learner, pathId, questions } = yield* studyLearner(26)

        yield* Effect.forEach(questions.slice(2), ({ id }) =>
          MarkFavoriteCommand.execute({ userId: learner.userId, pathId, questionId: id }),
        )
        yield* learner.mark(questions[0]!.id)
        yield* learner.mark(questions[1]!.id)

        const session = yield* learner.study.StartFavoritesSession({
          params: learner.path,
          payload: { questionCount: QuestionCount.make(2) },
        })

        const drawn = yield* learner.questions(session.id, 2)

        expect(drawn.map(({ questionId }) => questionId)).toEqual([
          questions[1]!.id,
          questions[0]!.id,
        ])

        yield* learner.unmark(questions[1]!.id)

        expect(yield* learner.questions(session.id, 2)).toEqual(
          drawn.map(question => ({
            ...question,
            isFavorite: question.questionId !== questions[1]!.id,
          })),
        )
      }),
    )

    it.effect('keeps one unfinished favourites session per scope, apart from study', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(1)
        const { learner, documentId } = fixture

        yield* markAll(fixture)

        const whole = yield* learner.startFavorites()
        const scoped = yield* learner.startFavorites(documentId)
        const regular = yield* learner.start(documentId)

        const read = (query: { documentId?: typeof documentId }) =>
          learner.study.GetFavoritesSession({ params: learner.path, query })

        expect((yield* read({}))!.id).toBe(whole.id)
        expect((yield* read({ documentId }))!.id).toBe(scoped.id)
        expect(regular.kind).toBe('study')
        expect(yield* refusalOf(learner.startFavorites())).toContain('AlreadyStarted')
      }),
    )

    it.effect('counts only the favourites of the chosen document', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(1)
        const other = yield* material(2)

        yield* markAll(fixture)
        yield* Effect.forEach(other.questions, ({ id }) => fixture.learner.mark(id))

        expect(yield* fixture.learner.favoritesPreview()).toMatchObject({
          favoriteQuestionCount: 3,
        })
        expect(yield* fixture.learner.favoritesPreview(other.documentId)).toMatchObject({
          document: { id: other.documentId },
          favoriteQuestionCount: 2,
        })

        const elsewhere = yield* material(1, StudyLearner.otherPathConfiguration)

        expect(yield* fixture.learner.favoritesPreview(elsewhere.documentId)).toBeNull()
        expect(
          yield* refusalOf(
            fixture.learner.study.StartFavoritesSession({
              params: fixture.learner.path,
              payload: { documentId: elsewhere.documentId, questionCount: QuestionCount.make(1) },
            }),
          ),
        ).toBe('DocumentNotFound')
      }),
    )

    it.effect('never covers a question by a favourites answer and leads back to study', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(1)
        const { learner, documentId } = fixture

        yield* markAll(fixture)

        const session = yield* learner.startFavorites()

        yield* learner.answer(session.id, 1)
        yield* learner.end(session.id)

        expect(yield* learner.preview({ documentId })).toMatchObject({
          document: { completedQuestionCount: 0 },
        })
        expect(yield* learner.summary(session.id)).toMatchObject({
          kind: 'favourites',
          document: null,
          result: { correct: 1 },
        })
        expect(yield* learner.nextStep(session.id)).toMatchObject({ type: 'start-study' })
      }),
    )

    it.effect('lists favourites newest first in pages, by document, with note presence', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(3)
        const { learner, questions, documentId } = fixture
        const other = yield* material(1)

        yield* markAll(fixture)
        yield* learner.mark(other.questions[0]!.id)
        yield* learner.saveNote(questions[2]!.id, 'Noted')

        const first = yield* favoritesOf(fixture, { limit: two })

        const rest = yield* favoritesOf(fixture, {
          limit: two,
          cursor: first.meta.hasMore ? first.meta.nextCursor : undefined,
        })

        expect([...listed(first), ...listed(rest)]).toEqual([
          other.questions[0]!.id,
          questions[2]!.id,
          questions[1]!.id,
          questions[0]!.id,
        ])
        expect(first.data[1]).toMatchObject({ document: { id: documentId }, hasNote: true })
        expect(listed(yield* favoritesOf(fixture, { documentId: other.documentId }))).toEqual([
          other.questions[0]!.id,
        ])

        yield* learner.unmark(questions[0]!.id)
        yield* withdrawExamQuestion(questions[1]!.revisionId)

        expect(listed(yield* favoritesOf(fixture, { documentId }))).toEqual([questions[2]!.id])
      }),
    )

    it.effect('saves, edits and clears a note of up to 2000 characters', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(1)
        const [question] = questions

        const save = (text: string) =>
          Effect.exit(Effect.suspend(() => learner.saveNote(question!.id, text)))

        expect((yield* save('a'.repeat(2001)))._tag).toBe('Failure')
        expect((yield* save('   '))._tag).toBe('Failure')
        expect(yield* learner.saveNote(question!.id, 'a'.repeat(2000))).toMatchObject({
          note: { refersToEarlierWording: false },
        })
        yield* learner.saveNote(question!.id, 'Edited')

        const session = yield* learner.start(documentId)

        expect(yield* learner.question(session.id, 1)).toMatchObject({
          note: { text: 'Edited' },
        })
        expect(yield* learner.clearNote(question!.id)).toEqual({
          questionId: question!.id,
          note: null,
        })
        expect(yield* learner.details(question!.id)).toMatchObject({ note: null })
      }),
    )

    it.effect('flags a note written for earlier wording only after a substantive change', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studyLearner(2)

        yield* Effect.forEach(questions, ({ id }) => learner.saveNote(id, 'Note'))
        yield* publishExamRevision(questions[0]!.id, substantiveChange)
        yield* publishExamRevision(questions[1]!.id, cosmeticChange)

        expect(yield* learner.details(questions[0]!.id)).toMatchObject({
          note: { refersToEarlierWording: true },
        })
        expect(yield* learner.details(questions[1]!.id)).toMatchObject({
          note: { refersToEarlierWording: false },
        })
      }),
    )

    it.effect('lists notes last edited first, in pages and by document', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(3)
        const { learner, questions, documentId } = fixture
        const [first, second, third] = questions.map(({ id }) => id)

        yield* learner.saveNote(first!, 'One')
        yield* learner.saveNote(second!, 'Two')
        yield* learner.saveNote(third!, 'Three')
        yield* learner.mark(first!)
        yield* learner.saveNote(first!, 'One again')

        const page = yield* notesOf(fixture, { limit: two })

        const rest = yield* notesOf(fixture, {
          limit: two,
          cursor: page.meta.hasMore ? page.meta.nextCursor : undefined,
        })

        expect([...listed(page), ...listed(rest)]).toEqual([first, third, second])
        expect(page.data[0]).toMatchObject({
          isFavorite: true,
          isWithdrawn: false,
          note: { text: 'One again' },
          document: { id: documentId },
        })
        expect(listed(yield* notesOf(fixture, { documentId }))).toHaveLength(3)

        yield* withdrawExamQuestion(questions[2]!.revisionId)

        expect((yield* notesOf(fixture)).data[1]).toMatchObject({
          questionId: third,
          isWithdrawn: true,
        })

        yield* learner.clearNote(third!)

        expect(listed(yield* notesOf(fixture))).toEqual([first, second])
      }),
    )

    it.effect('lists only the published questions of a document, in pages', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(3)
        const { learner, pathId, documentId, questions } = fixture

        yield* addExamQuestion(pathId, documentId, { published: false })
        yield* learner.mark(questions[0]!.id)
        yield* learner.saveNote(questions[1]!.id, 'Noted')

        const page = yield* questionsOf(fixture, { limit: two })

        const rest = yield* questionsOf(fixture, {
          limit: two,
          cursor: page.meta.hasMore ? page.meta.nextCursor : undefined,
        })

        expect([...page.data, ...rest.data]).toEqual(
          questions.map(({ id }, index) => ({
            questionId: id,
            body: 'Exam question',
            isFavorite: index === 0,
            hasNote: index === 1,
          })),
        )

        yield* withdrawExamQuestion(questions[0]!.revisionId)

        expect(listed(yield* questionsOf(fixture))).toEqual([questions[1]!.id, questions[2]!.id])
      }),
    )
  })
})
