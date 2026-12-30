import { expect } from '@effect/vitest'
import {
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'
import {
  examRuntime,
  publishExamRevision,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { reviewCardOf } from '~backend/testing/WrittenStudyStatements.js'

import { ReviewHistoryRepository } from '../application/ports/ReviewHistoryRepository.js'
import * as WrittenReviewPolicy from '../domain/WrittenReviewPolicy.js'
import * as StudyLearner from './StudyLearner.js'

const alreadyStartedTag: unknown = expect.stringContaining('AlreadyStarted')

const { studyLearner, material, atDay } = StudyLearner

const longAfter = 60

const oneQuestion = QuestionCount.make(1)

const studied = Effect.fnUntraced(function* (questionCount: number) {
  const fixture = yield* studyLearner(questionCount)
  const session = yield* fixture.learner.start(fixture.documentId)

  yield* fixture.learner.answerBeyondRateLimit(session.id, questionCount)
  yield* fixture.learner.end(session.id)

  return { ...fixture, session }
})

type Studied = Effect.Success<ReturnType<typeof studied>>

const reviewOne = Effect.fnUntraced(function* ({ learner, documentId }: Studied) {
  const session = yield* learner.study.StartReviewSession({
    params: learner.path,
    payload: { documentId, questionCount: oneQuestion },
  })

  yield* learner.answer(session.id, 1)
  yield* learner.end(session.id)

  return session
})

integration('written reviews', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('has nothing due and nothing scheduled for a new learner', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(1)

        expect(yield* learner.reviewPreview()).toMatchObject({
          document: null,
          dueQuestionCount: 0,
          nextDueAt: null,
          settings: null,
        })
        expect(
          yield* StudyLearner.refusalOf(
            learner.study.StartReviewSession({
              params: learner.path,
              payload: { documentId, questionCount: oneQuestion },
            }),
          ),
        ).toBe('StaleSessionPreview')
      }),
    )

    it.effect('waits for the next study day and then names the next due time', () =>
      Effect.gen(function* () {
        const { learner } = yield* studied(1)
        const sameDay = (yield* learner.reviewPreview())!

        expect(sameDay).toMatchObject({ dueQuestionCount: 0, settings: null })
        expect(sameDay.nextDueAt).not.toBeNull()

        yield* atDay(longAfter)

        expect(yield* learner.reviewPreview()).toMatchObject({
          dueQuestionCount: 1,
          settings: { defaultQuestionCount: 1 },
        })
      }),
    )

    it.effect('takes the most overdue questions first and is never padded', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(3)
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* learner.answer(session.id, 2, false)

        yield* atDay(longAfter)

        const review = yield* learner.startReview()
        const drawn = yield* learner.questions(review.id, 2)

        expect(review).toMatchObject({ kind: 'review', progress: { total: 2 } })
        expect(drawn.map(({ questionId }) => questionId)).toEqual([
          questions[1]!.id,
          questions[0]!.id,
        ])
      }),
    )

    it.effect('leaves out withdrawn questions and replaced content, not a cosmetic change', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* studied(3)

        yield* atDay(longAfter)
        yield* withdrawExamQuestion(questions[0]!.revisionId)
        yield* publishExamRevision(questions[1]!.id, substantiveChange)
        yield* publishExamRevision(questions[2]!.id, cosmeticChange)

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 1 })

        const review = yield* learner.startReview()

        expect(yield* learner.question(review.id, 1)).toMatchObject({
          questionId: questions[2]!.id,
        })
      }),
    )

    it.effect('draws only the due questions of the chosen document', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studied(1)
        const other = yield* material(1)
        const second = yield* learner.start(other.documentId)

        yield* learner.answer(second.id, 1)
        yield* atDay(longAfter)

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 2 })
        expect(yield* learner.reviewPreview(documentId)).toMatchObject({
          document: { id: documentId },
          dueQuestionCount: 1,
        })

        const review = yield* learner.startReview(other.documentId)

        expect(yield* learner.question(review.id, 1)).toMatchObject({
          questionId: other.questions[0]!.id,
        })
      }),
    )

    it.effect('has no preview and starts nothing for a document outside the path', () =>
      Effect.gen(function* () {
        const { learner } = yield* studied(1)
        const elsewhere = yield* material(1, StudyLearner.otherPathConfiguration)

        yield* atDay(longAfter)

        expect(yield* learner.reviewPreview(elsewhere.documentId)).toBeNull()
        expect(
          yield* StudyLearner.refusalOf(
            learner.study.StartReviewSession({
              params: learner.path,
              payload: { documentId: elsewhere.documentId, questionCount: oneQuestion },
            }),
          ),
        ).toBe('DocumentNotFound')
      }),
    )

    it.effect('keeps one unfinished review per scope, apart from regular study', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studied(2)

        yield* atDay(longAfter)

        const whole = yield* learner.startReview()
        const scoped = yield* learner.startReview(documentId)
        const regular = yield* learner.start(documentId)

        const read = (query: { documentId?: typeof documentId }) =>
          learner.study.GetReviewSession({ params: learner.path, query })

        expect((yield* read({}))!.id).toBe(whole.id)
        expect((yield* read({ documentId }))!.id).toBe(scoped.id)
        expect(regular.kind).toBe('study')
        expect(yield* Effect.flip(learner.startReview())).toMatchObject({
          _tag: alreadyStartedTag,
          sessionId: whole.id,
        })
      }),
    )

    it.effect('schedules a review answer without covering the question in the round', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(1)

        yield* learner.mark(questions[0]!.id)

        const favorites = yield* learner.startFavorites()

        yield* learner.answer(favorites.id, 1)
        yield* atDay(longAfter)

        const review = yield* learner.startReview()

        yield* learner.answer(review.id, 1)

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 0 })
        expect(yield* learner.preview({ documentId })).toMatchObject({
          document: { completedQuestionCount: 0 },
        })
      }),
    )

    it.effect('skips a question withdrawn during a review session and sums up its scope', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studied(2)

        yield* atDay(longAfter)

        const review = yield* learner.startReview(documentId)
        const first = (yield* learner.question(review.id, 1))!

        yield* withdrawExamQuestion(questions.find(({ id }) => id !== first.questionId)!.revisionId)

        const answered = yield* learner.answer(review.id, 1)

        expect(answered.session.progress).toMatchObject({ answered: 1, skipped: 1, percent: 100 })

        yield* learner.end(review.id)

        expect(yield* learner.summary(review.id)).toMatchObject({
          kind: 'review',
          document: { id: documentId },
          result: { correct: 1, correctPercent: 100 },
        })
      }),
    )

    it.effect('suggests reviews while questions are due, then regular study again', () =>
      Effect.gen(function* () {
        const fixture = yield* studied(2)

        yield* atDay(longAfter)

        const first = yield* reviewOne(fixture)

        expect(yield* fixture.learner.nextStep(first.id)).toMatchObject({
          type: 'review',
          document: { id: fixture.documentId },
          dueQuestionCount: 1,
        })

        const last = yield* reviewOne(fixture)

        expect(yield* fixture.learner.nextStep(last.id)).toMatchObject({
          type: 'start-study',
        })
      }),
    )

    it.effect('moves from a finished document review to the rest of the path', () =>
      Effect.gen(function* () {
        const fixture = yield* studied(1)
        const other = yield* material(1)
        const second = yield* fixture.learner.start(other.documentId)

        yield* fixture.learner.answer(second.id, 1)
        yield* fixture.learner.end(second.id)
        yield* atDay(longAfter)

        const review = yield* reviewOne(fixture)

        expect(yield* fixture.learner.nextStep(review.id)).toMatchObject({
          type: 'review',
          document: null,
          dueQuestionCount: 1,
        })
      }),
    )

    it.effect('continues an unfinished regular session once nothing is left to review', () =>
      Effect.gen(function* () {
        const fixture = yield* studied(1)
        const other = yield* material(1)
        const unfinished = yield* fixture.learner.start(other.documentId)

        yield* atDay(longAfter)

        const review = yield* reviewOne(fixture)

        expect(yield* fixture.learner.nextStep(review.id)).toMatchObject({
          type: 'continue-study',
          session: { id: unfinished.id },
        })
      }),
    )

    it.effect.each([
      [25, 'review'],
      [2, 'start-study'],
    ] as const)('follows regular study with %i questions due by %s', ([due, type]) =>
      Effect.gen(function* () {
        const { learner } = yield* studied(due)
        const other = yield* material(1)

        yield* atDay(longAfter)

        const session = yield* learner.start(other.documentId)

        yield* learner.answer(session.id, 1)
        yield* learner.end(session.id)

        expect(yield* learner.nextStep(session.id)).toMatchObject({ type })
      }),
    )

    it.effect(
      'keeps the card through a cosmetic revision and starts anew after a substantive one',
      () =>
        Effect.gen(function* () {
          const { learner, pathId, questions } = yield* studied(1)
          const questionId = questions[0]!.id
          const card = reviewCardOf(learner.userId, pathId, questionId)
          const before = yield* card

          yield* publishExamRevision(questionId, cosmeticChange)

          expect(yield* card).toEqual(before)

          yield* publishExamRevision(questionId, substantiveChange)

          expect(yield* card).toEqual(Option.none())
        }),
    )

    it.effect('replays the stored learning events into the stored review card', () =>
      Effect.gen(function* () {
        const fixture = yield* studied(1)
        const { learner, pathId, questions } = fixture
        const questionId = questions[0]!.id

        yield* atDay(longAfter)
        yield* reviewOne(fixture)
        yield* atDay(2 * longAfter)
        yield* reviewOne(fixture)

        const events = yield* ReviewHistoryRepository.use(reviewHistory =>
          reviewHistory.events(learner.userId, pathId, [questionId]),
        )

        const reviewScheduler = yield* ReviewScheduler

        const replayed = WrittenReviewPolicy.replayReviews(events, (card, rating, at) =>
          reviewScheduler.review(questionId, card, rating, at),
        )

        const stored = Option.getOrThrow(yield* reviewCardOf(learner.userId, pathId, questionId))
        const { dueAt, ...card } = Option.getOrThrow(replayed)

        expect(events).toHaveLength(3)
        expect(stored).toMatchObject({ ...card, reps: 3 })
        expect(DateTime.formatIso(stored.dueAt)).toBe(DateTime.formatIso(dueAt))
      }).pipe(Effect.provide(ReviewScheduler.layer)),
    )

    it.effect('keeps an answer to replaced content away from the card of the new content', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(1)
        const questionId = questions[0]!.id
        const card = reviewCardOf(learner.userId, pathId, questionId)
        const session = yield* learner.start(documentId)

        yield* publishExamRevision(questionId, substantiveChange)
        yield* learner.answer(session.id, 1, false)

        expect(yield* card).toEqual(Option.none())

        yield* learner.end(session.id)

        const next = yield* learner.start(documentId)

        yield* learner.answer(next.id, 1)

        expect(Option.getOrThrow(yield* card)).toMatchObject({
          scheduleStatus: 'review',
          reps: 1,
          lapses: 0,
        })
      }),
    )
  })
})
