import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCheck, publishOralExamRevision } from '~backend/testing/OralExamContent.js'
import { checkStatisticsOf, reviewStateOf } from '~backend/testing/OralStudyStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import { atDay, refusalOf, studyLearner } from './StudyLearner.js'

integration('oral reviews and session quizzes', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('brings an assessed question back once it falls due', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(2)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assess(id, 1, 'hard')
        yield* learner.end(id)

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 0 })

        yield* atDay(60)

        expect(yield* learner.reviewPreview(categoryId)).toMatchObject({ dueQuestionCount: 1 })

        const review = yield* learner.startReview(categoryId)

        expect((yield* learner.question(review.id, 1))!.questionId).toBe(questions[0]!.id)

        yield* learner.assess(review.id, 1, 'easy')

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 0 })
      }),
    )

    it.effect('forgets the review of substantively revised content', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(1)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assess(id, 1, 'hard')
        yield* atDay(60)
        yield* publishOralExamRevision(questions[0]!.id)

        expect(yield* learner.reviewPreview()).toMatchObject({ dueQuestionCount: 0 })
      }),
    )

    it.effect('offers a quiz after the session and counts each answer once', () =>
      Effect.gen(function* () {
        const { learner, categoryId, questions } = yield* studyLearner(2)
        const first = yield* addOralExamCheck(questions[0]!)
        const second = yield* addOralExamCheck(questions[1]!)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assessAll(id, 2)

        expect(yield* refusalOf(learner.startQuiz(id))).toBe('OralQuizUnavailable')

        yield* learner.end(id)

        expect(yield* learner.quiz(id)).toMatchObject({
          quiz: null,
          availableFormats: ['single_choice'],
        })

        const quiz = yield* learner.startQuiz(id)

        expect(yield* learner.startQuiz(id)).toEqual(quiz)

        const { data } = yield* learner.checks(id)

        expect(data).toMatchObject([{ position: 1 }, { position: 2 }])

        const checkAt = (index: number) =>
          [first, second].find(check =>
            data[index]!.options.some(option => option.id === check.rightOptionId),
          )!

        const right = [checkAt(0).rightOptionId]
        const answered = yield* learner.answerCheck(id, data[0]!.position, right)

        expect(answered.awardedXp).toBeGreaterThan(0)
        expect(answered.check.result).toMatchObject({ isCorrect: true })
        expect((yield* learner.answerCheck(id, data[0]!.position, right)).awardedXp).toBe(0)
        expect(
          yield* refusalOf(learner.answerCheck(id, data[0]!.position, [checkAt(0).wrongOptionId])),
        ).toBe('OralQuizCheckAlreadyAnswered')

        yield* learner.answerCheck(id, data[1]!.position, [checkAt(1).wrongOptionId])

        expect(yield* checkStatisticsOf(checkAt(1).revisionId)).toMatchObject([
          { answerCount: 1, correctCount: 0 },
        ])
        expect(yield* learner.quiz(id)).toMatchObject({ quiz: { answeredCount: 2 } })
      }),
    )

    it.effect('replays a wrong quiz answer into the review state, not a right one', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)

        const checks = [
          yield* addOralExamCheck(questions[0]!),
          yield* addOralExamCheck(questions[1]!),
        ]

        const { id } = yield* learner.start(categoryId)

        yield* learner.assessAll(id, 2)
        yield* learner.end(id)
        yield* learner.startQuiz(id)

        const { data } = yield* learner.checks(id)
        const repetitions = []

        for (const [index, isCorrect] of [false, true].entries()) {
          const position = data[index]!.position

          const check = checks.findIndex(({ rightOptionId }) =>
            data[index]!.options.some(option => option.id === rightOptionId),
          )

          const { rightOptionId, wrongOptionId } = checks[check]!

          yield* learner.answerCheck(id, position, [isCorrect ? rightOptionId : wrongOptionId])

          const state = yield* reviewStateOf(learner.userId, pathId, questions[check]!.id)

          repetitions.push(Option.getOrThrow(state).reps)
        }

        expect(repetitions).toEqual([2, 1])
      }),
    )

    it.effect('replays the evidence of the current content only', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(1)
        const questionId = questions[0]!.id

        const assessHard = Effect.gen(function* () {
          const { id } = yield* learner.start(categoryId)

          yield* learner.assess(id, 1, 'hard')
          yield* learner.end(id)

          return Option.getOrThrow(yield* reviewStateOf(learner.userId, pathId, questionId))
        })

        yield* assessHard
        yield* publishOralExamRevision(questionId)

        expect((yield* assessHard).reps).toBe(1)
      }),
    )
  })
})
