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
import type { StudySessionId } from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs, type RichContent } from '@inzpro/rich-content/rich-content'
import { type DateTime, Effect, Schema, Option } from 'effect'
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
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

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

export const sessionGoalVersion = (
  userId: UserId,
  pathId: QualificationPathId,
  sessionId: StudySessionId,
) =>
  runFixture(
    Effect.gen(function* () {
      const studyReader = yield* StudyReader
      const session = yield* studyReader.session(userId, pathId, sessionId)

      return Option.map(session, ({ goalVersion }) => goalVersion).pipe(Option.getOrUndefined)
    }),
  )

export const storedLearningRound = (userId: UserId, pathId: QualificationPathId) =>
  runFixture(
    Effect.gen(function* () {
      const studyReader = yield* StudyReader
      const progress = yield* studyReader.learningRound(userId, pathId)

      return progress.round
    }),
  )

export const startFixtureLearningRound = (
  userId: UserId,
  pathId: QualificationPathId,
  round: number,
) =>
  runFixture(
    StudyRepository.use(studyRepository =>
      studyRepository.storeLearningRound(userId, pathId, LearningRoundNumber.make(round)),
    ),
  )

export const currentReviewState = (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: WrittenQuestionId,
) =>
  runFixture(
    Effect.gen(function* () {
      const studyReader = yield* StudyReader

      const states = yield* studyReader.reviewStates(userId, pathId, [questionId])

      return Option.fromUndefinedOr(states.get(questionId))
    }),
  )

export const learningEventOnStudyDay = (
  userId: UserId,
  pathId: QualificationPathId,
  questionRevisionId: QuestionRevisionId,
  at: DateTime.Utc,
) =>
  runFixture(
    Effect.gen(function* () {
      const studyReader = yield* StudyReader

      const answered = yield* studyReader.answeredContentOnStudyDay(
        userId,
        pathId,
        [questionRevisionId],
        studyDayOf(at),
      )

      return answered.includes(questionRevisionId)
    }),
  )

export const writtenQuestionStatistics = (questionRevisionId: QuestionRevisionId) =>
  runFixture(StudyReader.use(studyReader => studyReader.questionStatistics(questionRevisionId)))

export const writtenAnswerOptionStatistics = (questionRevisionId: QuestionRevisionId) =>
  runFixture(StudyReader.use(studyReader => studyReader.answerOptionStatistics(questionRevisionId)))
