import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Effect, Option } from 'effect'
import { LearningRoundNumber, studyDayOf, studyMomentAt } from '~backend/modules/learning/public.js'
import { examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import {
  addOralExamQuestion,
  attachOralExamQuestion,
  otherOralExamConfiguration,
  takeOralQuestionOffPaths,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../application/ports/PersonalQuestionRepository.js'
import { QuestionDetailsReader } from '../application/ports/QuestionDetailsReader.js'
import { ReviewQueueReader } from '../application/ports/ReviewQueueReader.js'
import { StudyMaterialReader } from '../application/ports/StudyMaterialReader.js'
import { daysIn, studyLearner } from './StudyLearner.js'

const round = LearningRoundNumber.make(1)
const limit = QuestionCount.make(10)

const sorted = (ids: ReadonlyArray<string>) =>
  ids.toSorted((left, right) => left.localeCompare(right))

const idsOf = (found: ReadonlyArray<{ readonly questionId: string }>) =>
  sorted(found.map(({ questionId }) => questionId))

integration('available oral questions', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('studies only the published, standing questions assigned to the path', () =>
      Effect.gen(function* () {
        const { learner, categoryId, pathId, questions } = yield* studyLearner(3)
        const [available, withdrawn, moved] = questions.map(({ id }) => id)
        const { userId } = learner
        const studyMaterialReader = yield* StudyMaterialReader
        const personalQuestionReader = yield* PersonalQuestionReader
        const personalQuestionRepository = yield* PersonalQuestionRepository
        const questionDetailsReader = yield* QuestionDetailsReader
        const reviewQueueReader = yield* ReviewQueueReader
        const session = yield* learner.start(categoryId)

        yield* learner.assessAll(session.id, 3)

        const { id: draft } = yield* addOralExamQuestion(pathId, categoryId, 4, {
          published: false,
        })

        const assigned = [available!, withdrawn!, draft, moved!]

        yield* Effect.forEach(assigned, id =>
          Effect.andThen(
            personalQuestionRepository.markFavorite(userId, id),
            personalQuestionRepository.saveNote(userId, id, QuestionNoteText.make('note')),
          ),
        )

        const before = yield* studyMaterialReader.learningRound(userId, pathId)
        const otherPathId = yield* pathOf(otherOralExamConfiguration)

        yield* withdrawOralExamQuestion(questions[1]!.revisionId)
        yield* takeOralQuestionOffPaths({ id: moved!, categoryId }, userId)
        yield* attachOralExamQuestion(otherPathId, questions[2]!)

        const pool = { availableQuestionCount: 1, completedQuestionCount: 1 }
        const category = Option.some(categoryId)
        const everywhere = Option.none()
        const moment = studyMomentAt(daysIn(30))

        expect(yield* studyMaterialReader.learningRound(userId, pathId)).toEqual({
          ...before,
          questionCount: before.questionCount - 2,
          coveredQuestionCount: before.coveredQuestionCount - 2,
        })
        expect(
          yield* studyMaterialReader.category(userId, pathId, round, categoryId, everywhere),
        ).toMatchObject(Option.some(pool))
        expect(
          idsOf(
            (yield* studyMaterialReader.categoryQuestions(userId, pathId, categoryId, {})).data,
          ),
        ).toEqual([available])
        expect(
          idsOf(
            yield* studyMaterialReader.sessionCandidates(
              userId,
              pathId,
              round,
              categoryId,
              limit,
              everywhere,
              Option.none(),
            ),
          ),
        ).toEqual([available])

        const detailed = yield* Effect.filter(assigned, id =>
          questionDetailsReader
            .find(userId, pathId, id, everywhere, studyDayOf(daysIn(30)))
            .pipe(Effect.map(Option.isSome)),
        )

        expect(detailed).toEqual([available])
        expect(yield* personalQuestionReader.favoriteCount(userId, pathId, category)).toBe(1)
        expect(
          idsOf((yield* personalQuestionReader.favorites(userId, pathId, category, {})).data),
        ).toEqual([available])
        expect(
          idsOf(yield* personalQuestionReader.favoriteCandidates(userId, pathId, category, limit)),
        ).toEqual([available])
        expect(
          yield* reviewQueueReader.queue(userId, pathId, category, moment, everywhere),
        ).toMatchObject({ dueCount: 1 })
        expect(
          idsOf(
            yield* reviewQueueReader.candidates(
              userId,
              pathId,
              category,
              moment,
              limit,
              everywhere,
            ),
          ),
        ).toEqual([available])

        const onPath = yield* Effect.filter(assigned, id =>
          studyMaterialReader.isPathQuestion(pathId, id),
        )

        expect(onPath).toEqual([available, withdrawn])
        expect(
          idsOf((yield* personalQuestionReader.notes(userId, pathId, category, {})).data),
        ).toEqual(sorted([available!, withdrawn!]))
      }),
    )
  })
})
