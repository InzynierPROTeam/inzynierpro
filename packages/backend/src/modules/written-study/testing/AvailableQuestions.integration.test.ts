import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { coveredQuestions, uncoveredQuestions } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { LearningRoundNumber, studyDayOf, studyMomentAt } from '~backend/modules/learning/public.js'
import {
  addExamQuestion,
  attachExamQuestion,
  examRuntime,
  pathOf,
  takeQuestionOffPaths,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { PersonalQuestionReader } from '../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../application/ports/PersonalQuestionRepository.js'
import { QuestionDetailsReader } from '../application/ports/QuestionDetailsReader.js'
import { ReviewQueueReader } from '../application/ports/ReviewQueueReader.js'
import { StudyMaterialReader } from '../application/ports/StudyMaterialReader.js'
import { daysIn, otherPathConfiguration, studyLearner } from './StudyLearner.js'

const round = LearningRoundNumber.make(1)
const limit = QuestionCount.make(10)

const sorted = (ids: ReadonlyArray<string>) =>
  ids.toSorted((left, right) => left.localeCompare(right))

const idsOf = (found: ReadonlyArray<{ readonly questionId: string }>) =>
  sorted(found.map(({ questionId }) => questionId))

integration('available written questions', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('studies only the published, standing questions assigned to the path', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(3)
        const [available, withdrawn, moved] = questions.map(({ id }) => id)
        const { userId } = learner
        const studyMaterialReader = yield* StudyMaterialReader
        const personalQuestionReader = yield* PersonalQuestionReader
        const personalQuestionRepository = yield* PersonalQuestionRepository
        const questionDetailsReader = yield* QuestionDetailsReader
        const reviewQueueReader = yield* ReviewQueueReader
        const session = yield* learner.start(documentId)

        yield* Effect.forEach([1, 2, 3], position => learner.answer(session.id, position, false))

        const { id: draft } = yield* addExamQuestion(pathId, documentId, { published: false })
        const assigned = [available!, withdrawn!, draft, moved!]

        yield* Effect.forEach(assigned, id =>
          Effect.andThen(
            personalQuestionRepository.markFavorite(userId, id),
            personalQuestionRepository.saveNote(userId, id, QuestionNoteText.make('note')),
          ),
        )

        const before = yield* studyMaterialReader.learningRound(userId, pathId)
        const otherPathId = yield* pathOf(otherPathConfiguration)

        yield* withdrawExamQuestion(questions[1]!.revisionId)
        yield* takeQuestionOffPaths({ id: moved!, documentId }, userId)
        yield* attachExamQuestion(otherPathId, documentId, moved!)

        const pool = { availableQuestionCount: 1, completedQuestionCount: 1 }
        const document = Option.some(documentId)
        const moment = studyMomentAt(daysIn(30))

        const documents = yield* studyMaterialReader.documents(userId, pathId, round, {
          limit: PageLimit.make(100),
        })

        expect(yield* studyMaterialReader.learningRound(userId, pathId)).toEqual({
          ...before,
          questionCount: before.questionCount - 2,
          coveredQuestionCount: before.coveredQuestionCount - 2,
        })
        expect(
          yield* studyMaterialReader.document(userId, pathId, round, documentId),
        ).toMatchObject(Option.some(pool))
        expect(documents.data.find(found => found.id === documentId)).toMatchObject(pool)
        expect(
          idsOf(
            (yield* studyMaterialReader.documentQuestions(userId, pathId, documentId, {})).data,
          ),
        ).toEqual([available])
        expect(
          idsOf(
            yield* studyMaterialReader.sessionCandidates(
              userId,
              pathId,
              round,
              documentId,
              coveredQuestions,
              limit,
            ),
          ),
        ).toEqual([available])
        expect(
          yield* studyMaterialReader.sessionCandidates(
            userId,
            pathId,
            round,
            documentId,
            uncoveredQuestions,
            limit,
          ),
        ).toEqual([])

        const detailed = yield* Effect.filter(assigned, id =>
          questionDetailsReader
            .find(userId, pathId, id, studyDayOf(daysIn(30)))
            .pipe(Effect.map(Option.isSome)),
        )

        expect(detailed).toEqual([available])
        expect(yield* personalQuestionReader.favoriteCount(userId, pathId, document)).toBe(1)
        expect(
          idsOf((yield* personalQuestionReader.favorites(userId, pathId, document, {})).data),
        ).toEqual([available])
        expect(
          idsOf(yield* personalQuestionReader.favoriteCandidates(userId, pathId, document, limit)),
        ).toEqual([available])
        expect(yield* reviewQueueReader.queue(userId, pathId, document, moment)).toMatchObject({
          dueCount: 1,
        })
        expect(
          idsOf(yield* reviewQueueReader.candidates(userId, pathId, document, moment, limit)),
        ).toEqual([available])

        const onPath = yield* Effect.filter(assigned, id =>
          studyMaterialReader.isPathQuestion(userId, pathId, id),
        )

        expect(onPath).toEqual([available, withdrawn])
        expect(
          idsOf((yield* personalQuestionReader.notes(userId, pathId, document, {})).data),
        ).toEqual(sorted([available!, withdrawn!]))
      }),
    )
  })
})
