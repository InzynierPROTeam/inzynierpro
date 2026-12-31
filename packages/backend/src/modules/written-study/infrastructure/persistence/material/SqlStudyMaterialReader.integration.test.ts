import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { coveredQuestions, uncoveredQuestions } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { addStudyEvidence } from '~backend/testing/ContentRuleStatements.js'
import { addExamDocument, addExamQuestion, examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../../../application/ports/StudyProgressRepository.js'
import { studyLearner } from '../../../testing/StudyLearner.js'

const round = LearningRoundNumber.make(1)

const count = (value: number) => QuestionCount.make(value)

integration('SqlStudyMaterialReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect(
      'orders eligible questions by independent evidence without summing overlapping baselines',
      () =>
        Effect.gen(function* () {
          const { learner, documentId, pathId, questions } = yield* studyLearner(4)
          const studyMaterialReader = yield* StudyMaterialReader
          const studyProgressRepository = yield* StudyProgressRepository

          const candidates = (
            selection: typeof uncoveredQuestions | typeof coveredQuestions,
            limit: number,
          ) =>
            studyMaterialReader.sessionCandidates(
              learner.userId,
              pathId,
              round,
              documentId,
              selection,
              count(limit),
            )

          const written = questions.map(({ id }) => id).reverse()

          for (const [index, question] of questions.entries()) {
            yield* addStudyEvidence(question.id, index + 5, 'written')
          }

          yield* addStudyEvidence(questions[2]!.id, 4, 'written')
          const before = yield* candidates(uncoveredQuestions, 10)

          expect(before.map(({ questionId }) => questionId)).toEqual(written)
          expect(before.map(({ answerIds }) => answerIds.length)).toEqual([3, 3, 3, 3])
          expect(yield* candidates(uncoveredQuestions, 10)).toEqual(before)

          yield* studyProgressRepository.cover(
            learner.userId,
            pathId,
            before[1]!.questionId,
            before[1]!.questionRevisionId,
            round,
          )

          expect((yield* candidates(uncoveredQuestions, 2)).map(found => found.questionId)).toEqual(
            [written[0], written[2]],
          )
          expect((yield* candidates(coveredQuestions, 10)).map(found => found.questionId)).toEqual(
            written,
          )
        }),
    )

    it.effect('counts the coverage of a document and of the path', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(2)
        const studyMaterialReader = yield* StudyMaterialReader
        const studyProgressRepository = yield* StudyProgressRepository
        const before = yield* studyMaterialReader.learningRound(learner.userId, pathId)

        yield* studyProgressRepository.cover(
          learner.userId,
          pathId,
          questions[0]!.id,
          questions[0]!.revisionId,
          round,
        )

        expect(yield* studyMaterialReader.learningRound(learner.userId, pathId)).toEqual({
          ...before,
          coveredQuestionCount: 1,
        })
        expect(
          yield* studyMaterialReader.document(learner.userId, pathId, round, documentId),
        ).toMatchObject(Option.some({ availableQuestionCount: 2, completedQuestionCount: 1 }))

        const questionsOfDocument = yield* studyMaterialReader.documentQuestions(
          learner.userId,
          pathId,
          documentId,
          {},
        )

        expect(questionsOfDocument.data.map(({ questionId }) => questionId).toSorted()).toEqual(
          questions.map(({ id }) => id).toSorted(),
        )

        const listed = yield* studyMaterialReader.documents(learner.userId, pathId, round, {})

        expect(listed.data.length).toBeGreaterThan(0)
      }),
    )

    it.effect('continues from a document or past it', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const studyMaterialReader = yield* StudyMaterialReader
        const next = yield* addExamDocument(pathId)

        yield* addExamQuestion(pathId, next)

        const from = (skipsStartDocument: boolean) =>
          studyMaterialReader
            .nextDocument(learner.userId, pathId, {
              round,
              fromDocumentId: Option.some(documentId),
              skipsStartDocument,
            })
            .pipe(Effect.map(found => Option.getOrThrow(found).id))

        expect(yield* from(false)).toBe(documentId)
        expect(yield* from(true)).not.toBe(documentId)
      }),
    )

    it.effect('knows which documents and questions belong to the path', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(1)
        const elsewhere = yield* studyLearner(0)
        const studyMaterialReader = yield* StudyMaterialReader
        const outside = yield* addExamDocument(elsewhere.pathId)

        expect(
          yield* studyMaterialReader.isPathQuestion(learner.userId, pathId, questions[0]!.id),
        ).toBe(true)
        expect(
          Option.isSome(
            yield* studyMaterialReader.pathDocument(learner.userId, pathId, documentId),
          ),
        ).toBe(true)
        expect(yield* studyMaterialReader.pathDocument(learner.userId, pathId, outside)).toEqual(
          pathId === elsewhere.pathId ? expect.anything() : Option.none(),
        )
      }),
    )
  })
})
