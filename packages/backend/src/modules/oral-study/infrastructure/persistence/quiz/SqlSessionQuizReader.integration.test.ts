import { expect } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCheck } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { SessionQuizReader } from '../../../application/ports/SessionQuizReader.js'
import { learnerOn, studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlSessionQuizReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('offers the checks of every session question to their learner only', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const sessionQuizReader = yield* SessionQuizReader

        yield* addOralExamCheck(questions[0]!, 'true_false')
        yield* addOralExamCheck(questions[1]!)

        const { id: sessionId } = yield* learner.start(categoryId)

        yield* learner.assess(sessionId, 1)

        const offered = yield* learner.question(sessionId, 1)

        expect(yield* sessionQuizReader.availableFormats(sessionId)).toHaveLength(2)

        const candidates = yield* sessionQuizReader.candidates(sessionId, [
          'true_false',
          'single_choice',
        ])

        expect(
          candidates
            .map(candidate => candidate.sessionPosition)
            .toSorted((left, right) => left - right),
        ).toEqual([1, 2])
        expect(candidates.map(candidate => candidate.oralRevisionId)).toContain(
          offered!.oralRevisionId,
        )

        yield* learner.end(sessionId)
        yield* learner.startQuiz(sessionId, ['true_false', 'single_choice'])

        const key = { userId: learner.userId, pathId, sessionId }
        const other = yield* learnerOn(pathId)

        const [first] = (yield* sessionQuizReader.checks(key, {})).data

        expect(Option.isSome(yield* sessionQuizReader.check(key, first!.position))).toBe(true)

        for (const foreign of [
          { ...key, userId: other.userId },
          { ...key, pathId: QualificationPathId.make(categoryId) },
        ]) {
          expect(yield* sessionQuizReader.quiz(foreign)).toEqual(Option.none())
          expect(yield* sessionQuizReader.check(foreign, first!.position)).toEqual(Option.none())
          expect((yield* sessionQuizReader.checks(foreign, {})).data).toEqual([])
        }

        expect(yield* sessionQuizReader.quiz(key)).toMatchObject(
          Option.some({ checkCount: 2, answerableCount: 2 }),
        )
        expect((yield* sessionQuizReader.checks(key, {})).data).toMatchObject([
          { position: 1, isWithdrawn: false, answer: Option.none() },
          { position: 2, isWithdrawn: false, answer: Option.none() },
        ])

        const { id: quizId } = Option.getOrThrow(yield* sessionQuizReader.quiz(key))
        const drawn = (yield* sessionQuizReader.checks(key, {})).data

        const answer = (index: number, isCorrect: boolean) =>
          learner.answerCheck(sessionId, drawn[index]!.position, [
            drawn[index]!.options.find(option => option.isCorrect === isCorrect)!.id,
          ])

        const { id: otherSessionId } = yield* other.start(categoryId)

        yield* other.assess(otherSessionId, 1)
        yield* other.end(otherSessionId)
        yield* other.startQuiz(otherSessionId, ['true_false', 'single_choice'])

        const [theirs] = (yield* sessionQuizReader.checks(
          { userId: other.userId, pathId, sessionId: otherSessionId },
          {},
        )).data

        yield* other.answerCheck(otherSessionId, theirs!.position, [
          theirs!.options.find(option => !option.isCorrect)!.id,
        ])

        yield* answer(0, true)

        expect(yield* sessionQuizReader.hasIncorrectAnswer(quizId)).toBe(false)

        yield* answer(1, false)

        expect(yield* sessionQuizReader.hasIncorrectAnswer(quizId)).toBe(true)
      }),
    )
  })
})
