import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { addExamDocument } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../../application/ports/PersonalQuestionReader.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { studyLearner } from '../../testing/StudyLearner.js'

const count = (value: number) => QuestionCount.make(value)

integration('SqlPersonalQuestionReader', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('takes the most recently marked questions first', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(3)
        const personalQuestionReader = yield* PersonalQuestionReader
        const [first, second, third] = questions.map(({ id }) => id)

        yield* learner.mark(second!)
        yield* learner.mark(first!)
        yield* learner.mark(third!)

        const candidates = (limit: number) =>
          personalQuestionReader
            .favoriteCandidates(learner.userId, pathId, Option.some(documentId), count(limit))
            .pipe(Effect.map(found => found.map(({ questionId }) => questionId)))

        expect(yield* candidates(3)).toEqual([third, first, second])
        expect(yield* candidates(2)).toEqual([third, first])
      }),
    )

    it.effect('lists and counts favourites and notes of the asked scope', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(2)
        const personalQuestionReader = yield* PersonalQuestionReader
        const other = yield* addExamDocument(pathId)
        const [first, second] = questions.map(({ id }) => id)
        const inDocument = Option.some(documentId)

        yield* learner.mark(first!)
        yield* learner.saveNote(second!, 'Remember')

        expect(
          yield* personalQuestionReader.favoriteCount(learner.userId, pathId, inDocument),
        ).toBe(1)
        expect(
          yield* personalQuestionReader.favoriteCount(learner.userId, pathId, Option.none()),
        ).toBe(1)
        expect(
          yield* personalQuestionReader.favoriteCount(learner.userId, pathId, Option.some(other)),
        ).toBe(0)

        const favorites = yield* personalQuestionReader.favorites(
          learner.userId,
          pathId,
          inDocument,
          {},
        )

        expect(favorites.data).toMatchObject([{ questionId: first, hasNote: false }])

        const notes = yield* personalQuestionReader.notes(learner.userId, pathId, inDocument, {})

        expect(notes.data).toMatchObject([
          { questionId: second, isFavorite: false, note: { text: 'Remember' } },
        ])

        const annotations = yield* personalQuestionReader.annotations(learner.userId, [
          first!,
          second!,
        ])

        expect(annotations.get(first!)).toMatchObject({ isFavorite: true, note: Option.none() })
        expect(annotations.get(second!)).toMatchObject({
          isFavorite: false,
          note: Option.some({ text: 'Remember' }),
        })
      }),
    )
  })
})
