import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Option } from 'effect'
import { examRuntime, publishExamRevision } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../../../application/ports/PersonalQuestionRepository.js'
import { studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlPersonalQuestionRepository', shared => {
  shared.layer(examRuntime)(it => {
    const annotated = Effect.gen(function* () {
      const { mine, stranger } = yield* studyNeighbours(2)
      const personalQuestionReader = yield* PersonalQuestionReader
      const personalQuestionRepository = yield* PersonalQuestionRepository
      const [questionId, otherQuestionId] = mine.questions.map(({ id }) => id)

      const annotationOf = (userId: UserId, id: WrittenQuestionId) =>
        Effect.map(personalQuestionReader.annotations(userId, [id]), found =>
          Option.fromNullishOr(found.get(id)),
        )

      const annotateAll = Effect.gen(function* () {
        for (const userId of [mine.userId, stranger.userId]) {
          for (const id of [questionId!, otherQuestionId!]) {
            yield* personalQuestionRepository.markFavorite(userId, id)
            yield* personalQuestionRepository.saveNote(userId, id, textOf('Mine'))
          }
        }
      })

      return {
        userId: mine.userId,
        strangerId: stranger.userId,
        questionId: questionId!,
        otherQuestionId: otherQuestionId!,
        personalQuestionRepository,
        annotation: annotationOf(mine.userId, questionId!),
        annotationOf,
        annotateAll,
        others: Effect.all([
          annotationOf(mine.userId, otherQuestionId!),
          annotationOf(stranger.userId, questionId!),
        ]),
      }
    })

    const textOf = (text: string) => QuestionNoteText.make(text)

    const kept = Option.some({ isFavorite: true, note: Option.some({ text: 'Mine' }) })

    it.effect('marks once', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation } = yield* annotated

        yield* personalQuestionRepository.markFavorite(userId, questionId)
        yield* personalQuestionRepository.markFavorite(userId, questionId)

        expect(yield* annotation).toMatchObject(Option.some({ isFavorite: true }))
      }),
    )

    it.effect('unmarks one question of one account only', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation, annotateAll, others } =
          yield* annotated

        yield* annotateAll
        yield* personalQuestionRepository.unmarkFavorite(userId, questionId)

        expect(yield* annotation).toMatchObject(Option.some({ isFavorite: false }))
        expect(yield* others).toMatchObject([kept, kept])
      }),
    )

    it.effect('keeps one note per question and tells it from the current wording', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation } = yield* annotated

        yield* personalQuestionRepository.saveNote(userId, questionId, textOf('First'))

        const { revisionId } = yield* publishExamRevision(questionId, 'substantive')

        const saved = yield* personalQuestionRepository.saveNote(
          userId,
          questionId,
          textOf('Second'),
        )

        expect(saved).toMatchObject({ text: 'Second', refersToEarlierWording: false })
        expect(yield* annotation).toMatchObject(
          Option.some({ note: Option.some({ text: 'Second', questionRevisionId: revisionId }) }),
        )
      }),
    )

    it.effect('clears the note of one question of one account only', () =>
      Effect.gen(function* () {
        const { userId, questionId, personalQuestionRepository, annotation, annotateAll, others } =
          yield* annotated

        yield* annotateAll
        yield* personalQuestionRepository.clearNote(userId, questionId)

        expect(yield* annotation).toMatchObject(
          Option.some({ isFavorite: true, note: Option.none() }),
        )
        expect(yield* others).toMatchObject([kept, kept])
      }),
    )

    it.effect('deletes the favourites and notes of one account only', () =>
      Effect.gen(function* () {
        const {
          userId,
          strangerId,
          questionId,
          otherQuestionId,
          personalQuestionRepository,
          annotationOf,
          annotateAll,
        } = yield* annotated

        yield* annotateAll
        yield* personalQuestionRepository.deleteAccount(userId)

        for (const id of [questionId, otherQuestionId]) {
          expect(yield* annotationOf(userId, id)).toMatchObject(
            Option.some({ isFavorite: false, note: Option.none() }),
          )
          expect(yield* annotationOf(strangerId, id)).toMatchObject(kept)
        }
      }),
    )
  })
})
