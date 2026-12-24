import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  KnowledgeCheckFormat,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  type RevisionChangeKind,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  type RegionalSourceKind,
  recollectionRegionalSource,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs, type RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { assignOralQuestion } from '~backend/modules/learning-content/application/AssignOralQuestionCommand.js'
import { createOralQuestion } from '~backend/modules/learning-content/application/CreateOralQuestionCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import {
  NewOralKnowledgeCheck,
  NewOralQuestion,
  NewOralRevision,
  type NewQuestionReference,
  OralDraftEdit,
  type OralQuestionAssignment,
  OralQuestionCategory,
  OralRevisionWithdrawal,
  RegionalQuestionLink,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { OralSessionQuizReader } from '~backend/modules/oral-study/application/OralSessionQuizReader.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import { selfAssessmentXpOf } from '~backend/testing/OralStudyStatements.js'

export const storedOralLearningRound = (userId: UserId, pathId: QualificationPathId) =>
  runFixture(
    Effect.gen(function* () {
      const oralStudyReader = yield* OralStudyReader
      const progress = yield* oralStudyReader.learningRound(userId, pathId)

      return progress.round
    }),
  )

export const startFixtureOralLearningRound = (
  userId: UserId,
  pathId: QualificationPathId,
  round: number,
) =>
  runFixture(
    OralStudyRepository.use(oralStudyRepository =>
      oralStudyRepository.storeLearningRound(userId, pathId, LearningRoundNumber.make(round)),
    ),
  )

export const storedSelfAssessmentXp = (sessionId: OralStudySessionId) =>
  runFixture(selfAssessmentXpOf(sessionId))

export const currentOralReviewState = (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
) =>
  runFixture(
    Effect.gen(function* () {
      const oralStudyReader = yield* OralStudyReader

      return yield* oralStudyReader.reviewState(userId, pathId, questionId)
    }),
  )

export const addFixtureOralCategory = (name = 'Test-only oral category') =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const category = yield* Schema.decodeEffect(OralQuestionCategory)({
        id: SecureRandom.uuidV7Unsafe(),
        name,
      })

      yield* learningContentRepository.createOralCategory(category)

      return category.id
    }),
  )

export const addFixtureOralQuestion = (
  pathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  position: number,
  published = true,
  answer: typeof RichContent.Encoded = paragraphs('Test-only oral answer'),
  references: ReadonlyArray<typeof NewQuestionReference.Encoded> = [],
) =>
  runFixture(
    Effect.gen(function* () {
      const question = yield* Schema.decodeEffect(NewOralQuestion)({
        id: SecureRandom.uuidV7Unsafe(),
        revisionId: SecureRandom.uuidV7Unsafe(),
        categoryId,
        position,
        qualificationPathId: pathId,
        body: paragraphs('Test-only oral question'),
        answer,
        references,
        published,
      })

      yield* createOralQuestion(question)

      return question
    }),
  )

export const assignFixtureOralQuestion = (
  pathId: QualificationPathId,
  question: OralQuestionAssignment,
) => runFixture(assignOralQuestion(pathId, question))

export const editFixtureOralDraft = (
  revisionId: OralRevisionId,
  answer: typeof RichContent.Encoded = paragraphs('Edited oral answer'),
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const edit = yield* Schema.decodeEffect(OralDraftEdit)({
        revisionId,
        body: paragraphs('Edited oral question'),
        answer,
      })

      yield* learningContentRepository.editOralDraft(edit)
    }),
  )

export const publishFixtureOralRevision = (
  questionId: OralQuestionId,
  changeKind: RevisionChangeKind = substantiveChange,
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const revision = yield* Schema.decodeEffect(NewOralRevision)({
        questionId,
        revisionId: SecureRandom.uuidV7Unsafe(),
        changeKind,
        body: paragraphs('Test-only revised oral question'),
        answer: paragraphs('Test-only revised oral answer'),
        references: [],
      })

      yield* Transaction.use(transaction =>
        transaction.run(learningContentRepository.publishOralRevision(revision)),
      )

      return revision
    }),
  )

export const linkFixtureOralQuestionToChamber = (
  questionId: OralQuestionId,
  districtChamberId: string,
  sourceKind: RegionalSourceKind = recollectionRegionalSource,
  recordedAt = '2026-06-12T10:00:00.000Z',
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const link = yield* Schema.decodeEffect(RegionalQuestionLink)({
        questionId,
        districtChamberId,
        sourceKind,
        recordedAt,
      })

      yield* learningContentRepository.linkOralQuestionToChamber(link)
    }),
  )

export const withdrawFixtureOralRevision = (
  revisionId: OralRevisionId,
  reason = 'Test-only fault in the oral answer',
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const withdrawal = yield* Schema.decodeEffect(OralRevisionWithdrawal)({ revisionId, reason })

      yield* learningContentRepository.withdrawOralRevision(withdrawal)
    }),
  )

type FixtureKnowledgeCheckOption = { readonly text: string; readonly isCorrect: boolean }

export const addFixtureKnowledgeCheck = (
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  format: KnowledgeCheckFormat,
  options: ReadonlyArray<FixtureKnowledgeCheckOption>,
  published = true,
  explanation: typeof RichContent.Encoded = paragraphs('Test-only check explanation'),
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const check = yield* Schema.decodeEffect(NewOralKnowledgeCheck)({
        id: SecureRandom.uuidV7Unsafe(),
        revisionId: SecureRandom.uuidV7Unsafe(),
        questionId,
        oralRevisionId,
        format,
        prompt: `Test-only ${format} check`,
        options: options.map(option => ({ id: SecureRandom.uuidV7Unsafe(), ...option })),
        explanation,
        published,
      })

      yield* Transaction.use(transaction =>
        transaction.run(learningContentRepository.createKnowledgeCheck(check)),
      )

      return check
    }),
  )

export const oralSelfAssessmentStatistics = (oralRevisionId: OralRevisionId) =>
  runFixture(
    OralStudyReader.use(oralStudyReader =>
      oralStudyReader.selfAssessmentStatistics(oralRevisionId),
    ),
  )

export const oralKnowledgeCheckStatistics = (
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
) =>
  runFixture(
    OralSessionQuizReader.use(oralSessionQuizReader =>
      oralSessionQuizReader.checkStatistics(knowledgeCheckRevisionId),
    ),
  )
