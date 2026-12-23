import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type RevisionChangeKind,
  substantiveChange,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs, type RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { attachPathDocument } from '~backend/modules/learning-content/application/AttachPathDocumentCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import {
  NewQuestion,
  NewQuestionReference,
  NewQuestionRevision,
  QuestionRevisionWithdrawal,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { StudyProgressRepository } from '~backend/modules/written-study/application/ports/StudyProgressRepository.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import {
  answerOptionStatisticsOf,
  questionStatisticsOf,
  reviewCardOf,
} from '~backend/testing/WrittenStudyStatements.js'

export const addFixtureQuestion = (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  published = true,
  explanation: typeof RichContent.Encoded = paragraphs('Fixture'),
  references: ReadonlyArray<typeof NewQuestionReference.Encoded> = [],
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const revisionId = SecureRandom.uuidV7Unsafe()

      const question = yield* Schema.decodeEffect(NewQuestion)({
        id: SecureRandom.uuidV7Unsafe(),
        revisionId,
        documentId,
        qualificationPathId: pathId,
        body: 'Test-only question',
        answers: [
          {
            id: SecureRandom.uuidV7Unsafe(),
            questionRevisionId: revisionId,
            text: 'A',
            isCorrect: true,
          },
          {
            id: SecureRandom.uuidV7Unsafe(),
            questionRevisionId: revisionId,
            text: 'B',
            isCorrect: false,
          },
          {
            id: SecureRandom.uuidV7Unsafe(),
            questionRevisionId: revisionId,
            text: 'C',
            isCorrect: false,
          },
        ],
        explanation,
        references,
        published,
      })

      yield* Transaction.use(transaction =>
        transaction.run(learningContentRepository.createQuestion(question, initialRevision)),
      )

      return question
    }),
  )

export const attachFixtureQuestion = (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  questionId: WrittenQuestionId,
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      yield* attachPathDocument(pathId, documentId)
      yield* learningContentRepository.attachQuestion(pathId, documentId, questionId)
    }),
  )

export const publishFixtureRevision = (
  questionId: WrittenQuestionId,
  changeKind: RevisionChangeKind = substantiveChange,
  explanation: typeof RichContent.Encoded = paragraphs('Revised fixture'),
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository
      const revisionId = SecureRandom.uuidV7Unsafe()

      const revision = yield* Schema.decodeEffect(NewQuestionRevision)({
        questionId,
        revisionId,
        changeKind,
        body: 'Test-only revised question',
        answers: ['D', 'E', 'F'].map((text, index) => ({
          id: SecureRandom.uuidV7Unsafe(),
          questionRevisionId: revisionId,
          text,
          isCorrect: index === 0,
        })),
        explanation,
        references: [],
      })

      yield* Transaction.use(transaction =>
        transaction.run(learningContentRepository.publishRevision(revision)),
      )

      return revision
    }),
  )

export const addFixtureWrittenReference = (
  revisionId: QuestionRevisionId,
  reference: typeof NewQuestionReference.Encoded,
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      yield* learningContentRepository.addWrittenReference(
        revisionId,
        yield* Schema.decodeEffect(NewQuestionReference)(reference),
      )
    }),
  )

export const withdrawFixtureRevision = (
  revisionId: QuestionRevisionId,
  reason = 'Test-only fault in the answer key',
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const withdrawal = yield* Schema.decodeEffect(QuestionRevisionWithdrawal)({
        revisionId,
        reason,
      })

      yield* learningContentRepository.withdrawRevision(withdrawal)
    }),
  )

export const startFixtureLearningRound = (
  userId: UserId,
  pathId: QualificationPathId,
  round: number,
) =>
  runFixture(
    StudyProgressRepository.use(studyProgressRepository =>
      studyProgressRepository.storeRound(userId, pathId, LearningRoundNumber.make(round)),
    ),
  )

export const currentReviewState = (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: WrittenQuestionId,
) => runFixture(reviewCardOf(userId, pathId, questionId))

export const writtenQuestionStatistics = (questionRevisionId: QuestionRevisionId) =>
  runFixture(questionStatisticsOf(questionRevisionId))

export const writtenAnswerOptionStatistics = (questionRevisionId: QuestionRevisionId) =>
  runFixture(answerOptionStatisticsOf(questionRevisionId))
