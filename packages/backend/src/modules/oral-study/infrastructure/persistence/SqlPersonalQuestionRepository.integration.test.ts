import { expect } from '@effect/vitest'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../../application/ports/PersonalQuestionRepository.js'
import { studyNeighbours } from '../../testing/StudyLearner.js'

integration('SqlPersonalQuestionRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('keeps one favourite and one note a question until the account goes', () =>
      Effect.gen(function* () {
        const { mine, stranger } = yield* studyNeighbours(1)
        const personalQuestionRepository = yield* PersonalQuestionRepository
        const personalQuestionReader = yield* PersonalQuestionReader
        const questionId = mine.questions[0]!.id

        const counts = (userId: typeof mine.userId) =>
          Effect.all({
            favorites: personalQuestionReader.favoriteCount(userId, mine.pathId, Option.none()),
            notes: Effect.map(
              personalQuestionReader.notes(userId, mine.pathId, Option.none(), {}),
              page => page.data.length,
            ),
          })

        for (const userId of [mine.userId, stranger.userId]) {
          yield* personalQuestionRepository.markFavorite(userId, questionId)
          yield* personalQuestionRepository.markFavorite(userId, questionId)
          yield* personalQuestionRepository.saveNote(
            userId,
            questionId,
            QuestionNoteText.make('first'),
          )
        }

        expect(
          yield* personalQuestionRepository.saveNote(
            mine.userId,
            questionId,
            QuestionNoteText.make('second'),
          ),
        ).toMatchObject({ text: 'second' })
        expect(yield* counts(mine.userId)).toEqual({ favorites: 1, notes: 1 })

        yield* personalQuestionRepository.unmarkFavorite(mine.userId, questionId)
        yield* personalQuestionRepository.clearNote(mine.userId, questionId)

        expect(yield* counts(mine.userId)).toEqual({ favorites: 0, notes: 0 })

        yield* personalQuestionRepository.deleteAccount(stranger.userId)

        expect(yield* counts(stranger.userId)).toEqual({ favorites: 0, notes: 0 })
      }),
    )
  })
})
