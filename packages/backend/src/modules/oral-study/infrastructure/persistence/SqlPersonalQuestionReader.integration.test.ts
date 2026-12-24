import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../application/ports/PersonalQuestionReader.js'
import { atDay, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlPersonalQuestionReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('lists favourites from the most recently added', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(3)
        const personalQuestionReader = yield* PersonalQuestionReader
        const userId = learner.userId
        const inCategory = Option.some(categoryId)

        yield* learner.mark(questions[1]!.id)
        yield* atDay(1)
        yield* learner.mark(questions[0]!.id)
        yield* learner.saveNote(questions[2]!.id, 'note')

        const newestFirst = [questions[0]!.id, questions[1]!.id]

        expect(yield* personalQuestionReader.favoriteCount(userId, pathId, inCategory)).toBe(2)
        expect(
          (yield* personalQuestionReader.favoriteCandidates(
            userId,
            pathId,
            inCategory,
            QuestionCount.make(2),
          )).map(candidate => candidate.questionId),
        ).toEqual(newestFirst)

        const first = yield* personalQuestionReader.favorites(userId, pathId, Option.none(), {
          limit: PageLimit.make(1),
        })

        const rest = yield* personalQuestionReader.favorites(userId, pathId, Option.none(), {
          limit: PageLimit.make(1),
          cursor: first.meta.nextCursor,
        })

        expect([...first.data, ...rest.data].map(item => item.questionId)).toEqual(newestFirst)
        expect(
          (yield* personalQuestionReader.notes(userId, pathId, inCategory, {})).data,
        ).toMatchObject([{ questionId: questions[2]!.id }])
      }),
    )
  })
})
