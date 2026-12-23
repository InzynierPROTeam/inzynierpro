import { expect } from '@effect/vitest'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Option } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../../application/ports/PersonalQuestionRepository.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { studyLearner } from '../../testing/StudyLearner.js'

integration('SqlPersonalQuestionRepository', shared => {
  shared.layer(adaptersRuntime)(it => {
    const annotated = Effect.gen(function* () {
      const { learner, questions } = yield* studyLearner(1)
      const personalQuestionReader = yield* PersonalQuestionReader
      const personalQuestionRepository = yield* PersonalQuestionRepository
      const questionId = questions[0]!.id

      const annotation = Effect.map(
        personalQuestionReader.annotations(learner.userId, [questionId]),
        found => Option.fromNullishOr(found.get(questionId)),
      )

      return {
        userId: learner.userId,
        questionId,
        personalQuestionRepository,
        annotation,
      }
    })

    const textOf = (text: string) => QuestionNoteText.make(text)

    it.effect('marks once and unmarks', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation } = yield* annotated

        yield* personalQuestionRepository.markFavorite(userId, questionId)
        yield* personalQuestionRepository.markFavorite(userId, questionId)

        expect(yield* annotation).toMatchObject(Option.some({ isFavorite: true }))

        yield* personalQuestionRepository.unmarkFavorite(userId, questionId)

        expect(Option.exists(yield* annotation, found => found.isFavorite)).toBe(false)
      }),
    )

    it.effect('keeps one note per question and clears it', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation } = yield* annotated

        yield* personalQuestionRepository.saveNote(userId, questionId, textOf('First'))

        const saved = yield* personalQuestionRepository.saveNote(
          userId,
          questionId,
          textOf('Second'),
        )

        expect(saved).toMatchObject({ text: 'Second', refersToEarlierWording: false })
        expect(yield* annotation).toMatchObject(
          Option.some({ note: Option.some({ text: 'Second' }) }),
        )

        yield* personalQuestionRepository.clearNote(userId, questionId)

        expect(Option.exists(yield* annotation, found => Option.isSome(found.note))).toBe(false)
      }),
    )

    it.effect('deletes the favourites and notes of one account only', () =>
      Effect.gen(function* () {
        const deleted = yield* annotated
        const kept = yield* annotated

        for (const { userId, questionId, personalQuestionRepository } of [deleted, kept]) {
          yield* personalQuestionRepository.markFavorite(userId, questionId)
          yield* personalQuestionRepository.saveNote(userId, questionId, textOf('Mine'))
        }

        yield* deleted.personalQuestionRepository.deleteAccount(deleted.userId)

        expect(yield* deleted.annotation).toMatchObject(
          Option.some({ isFavorite: false, note: Option.none() }),
        )
        expect(yield* kept.annotation).toMatchObject(Option.some({ isFavorite: true }))
      }),
    )
  })
})
