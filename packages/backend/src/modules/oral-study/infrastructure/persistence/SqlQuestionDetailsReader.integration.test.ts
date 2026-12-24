import { expect } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QuestionDetailsReader } from '../../application/ports/QuestionDetailsReader.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlQuestionDetailsReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('reads a question of the path with the learner marks', () =>
      Effect.gen(function* () {
        const { learner, pathId, questions } = yield* studyLearner(1)
        const questionDetailsReader = yield* QuestionDetailsReader
        const questionId = questions[0]!.id

        const find = (id: typeof questionId) =>
          questionDetailsReader.find(
            learner.userId,
            pathId,
            id,
            Option.none(),
            studyDayOf(daysIn(0)),
          )

        yield* learner.mark(questionId)
        yield* learner.saveNote(questionId, 'mine')

        expect(yield* find(questionId)).toMatchObject(
          Option.some({ isFavorite: true, note: Option.some({ text: 'mine' }) }),
        )
        expect(yield* find(OralQuestionId.make(pathId))).toEqual(Option.none())
      }),
    )
  })
})
