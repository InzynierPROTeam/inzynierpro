import { expect } from '@effect/vitest'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../../../application/ports/PersonalQuestionRepository.js'
import { studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlPersonalQuestionRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('keeps one favourite and one note a question until it is removed', () =>
      Effect.gen(function* () {
        const { mine, myOtherPath, stranger } = yield* studyNeighbours(1)
        const personalQuestionRepository = yield* PersonalQuestionRepository
        const personalQuestionReader = yield* PersonalQuestionReader

        const mark = Effect.fnUntraced(function* ({ userId, questions }: typeof mine) {
          const questionId = questions[0]!.id

          yield* personalQuestionRepository.markFavorite(userId, questionId)
          yield* personalQuestionRepository.markFavorite(userId, questionId)
          yield* personalQuestionRepository.saveNote(
            userId,
            questionId,
            QuestionNoteText.make('first'),
          )

          return yield* personalQuestionRepository.saveNote(
            userId,
            questionId,
            QuestionNoteText.make('second'),
          )
        })

        const counts = ({ userId, pathId }: typeof mine) =>
          Effect.all({
            favorites: personalQuestionReader.favoriteCount(userId, pathId, Option.none()),
            notes: Effect.map(
              personalQuestionReader.notes(userId, pathId, Option.none(), {}),
              page => page.data.length,
            ),
          })

        const one = { favorites: 1, notes: 1 }
        const none = { favorites: 0, notes: 0 }

        for (const owner of [mine, myOtherPath, stranger]) {
          expect(yield* mark(owner)).toMatchObject({ text: 'second' })
          expect(yield* counts(owner)).toEqual(one)
        }

        yield* personalQuestionRepository.unmarkFavorite(mine.userId, mine.questions[0]!.id)
        yield* personalQuestionRepository.clearNote(mine.userId, mine.questions[0]!.id)

        expect(yield* counts(mine)).toEqual(none)
        expect(yield* counts(myOtherPath)).toEqual(one)
        expect(yield* counts(stranger)).toEqual(one)

        yield* personalQuestionRepository.deleteAccount(mine.userId)

        expect(yield* counts(myOtherPath)).toEqual(none)
        expect(yield* counts(stranger)).toEqual(one)
      }),
    )
  })
})
