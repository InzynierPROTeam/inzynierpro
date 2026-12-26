import { expect } from '@effect/vitest'
import { DateTime, Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCheck } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SessionQuizReader } from '../../../application/ports/SessionQuizReader.js'
import { SessionQuizRepository } from '../../../application/ports/SessionQuizRepository.js'
import { studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlSessionQuizRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('stores a quiz and the answer to its check', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(1)
        const sessionQuizRepository = yield* SessionQuizRepository
        const sessionQuizReader = yield* SessionQuizReader
        const check = yield* addOralExamCheck(questions[0]!)
        const { id: sessionId } = yield* learner.start(categoryId)
        const key = { userId: learner.userId, pathId, sessionId }

        yield* learner.assess(sessionId, 1)

        const [candidate] = yield* sessionQuizReader.candidates(sessionId, ['single_choice'])
        const drawn = candidate!.optionIds.toReversed()

        yield* sessionQuizRepository.create({
          sessionId,
          checks: [{ ...candidate!, optionIds: drawn }],
        })

        const quiz = Option.getOrThrow(yield* sessionQuizReader.quiz(key))

        expect(quiz).toMatchObject({ checkCount: 1, answeredCount: 0 })

        const [first] = (yield* sessionQuizReader.checks(key, {})).data

        expect(first!.options.map(option => option.id)).toEqual(drawn)

        yield* sessionQuizRepository.recordAnswer(quiz.id, first!.position, {
          selectedOptionIds: [check.wrongOptionId],
          isCorrect: false,
          answeredAt: yield* DateTime.now,
        })

        expect(yield* sessionQuizReader.check(key, first!.position)).toMatchObject(
          Option.some({
            answer: Option.some({
              selectedOptionIds: [check.wrongOptionId],
              isCorrect: false,
            }),
          }),
        )
        expect(yield* sessionQuizReader.hasIncorrectAnswer(quiz.id)).toBe(true)
      }),
    )
  })
})
