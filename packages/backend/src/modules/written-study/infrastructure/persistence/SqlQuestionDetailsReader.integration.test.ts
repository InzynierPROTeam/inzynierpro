import { expect } from '@effect/vitest'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QuestionDetailsReader } from '../../application/ports/QuestionDetailsReader.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlQuestionDetailsReader', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('joins the question with what this learner did with it', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(1)
        const questionDetailsReader = yield* QuestionDetailsReader
        const questionId = questions[0]!.id

        const details = questionDetailsReader.find(
          learner.userId,
          pathId,
          questionId,
          studyDayOf(daysIn(0)),
        )

        expect(Option.getOrThrow(yield* details)).toMatchObject({
          questionId,
          learning: { answerCount: 0, correctCount: 0, lastAnswer: Option.none() },
          isFavorite: false,
          note: Option.none(),
        })

        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1, false)
        yield* learner.mark(questionId)
        yield* learner.saveNote(questionId, 'Remember')

        const found = Option.getOrThrow(yield* details)

        expect(found.answers).toHaveLength(3)
        expect(found).toMatchObject({
          learning: {
            answerCount: 1,
            correctCount: 0,
            lastAnswer: Option.some({ isCorrect: false, isAssisted: false }),
          },
          isFavorite: true,
          note: Option.some({ text: 'Remember', refersToEarlierWording: false }),
        })
      }),
    )

    it.effect('finds no question outside the path', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* studyLearner(0)
        const questionDetailsReader = yield* QuestionDetailsReader

        expect(
          yield* questionDetailsReader.find(
            learner.userId,
            pathId,
            WrittenQuestionId.make('019a0000-0000-7000-8000-000000000999'),
            studyDayOf(daysIn(0)),
          ),
        ).toEqual(Option.none())
      }),
    )
  })
})
