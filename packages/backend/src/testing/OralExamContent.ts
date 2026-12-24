import {
  type KnowledgeCheckFormat,
  OralKnowledgeCheckOptionId,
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
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { createOralQuestion } from '~backend/modules/learning-content/application/CreateOralQuestionCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import {
  NewOralKnowledgeCheck,
  NewOralQuestion,
  NewOralRevision,
  OralQuestionCategory,
  OralRevisionWithdrawal,
  RegionalQuestionLink,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'

import { examConfiguration, otherExamConfiguration } from './ExamContent.js'

export const oralExamConfiguration = { ...examConfiguration, accessScope: 'both' as const }

export const otherOralExamConfiguration = {
  ...otherExamConfiguration,
  accessScope: 'both' as const,
}

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

export const addOralExamCategory = Effect.fnUntraced(function* () {
  const learningContentRepository = yield* LearningContentRepository
  const id = yield* uuid

  const category = yield* Schema.decodeEffect(OralQuestionCategory)({
    id,
    name: `Oral exam category ${id}`,
  })

  yield* learningContentRepository.createOralCategory(category)

  return category.id
})

export const addOralExamQuestion = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  position: number,
) {
  const question = yield* Schema.decodeEffect(NewOralQuestion)({
    id: yield* uuid,
    revisionId: yield* uuid,
    categoryId,
    position,
    qualificationPathId: pathId,
    body: paragraphs('Oral exam question'),
    answer: paragraphs('Oral exam answer'),
    references: [],
    published: true,
  })

  yield* createOralQuestion(question)

  return question
})

export const publishOralExamRevision = Effect.fnUntraced(function* (
  questionId: OralQuestionId,
  changeKind: RevisionChangeKind = substantiveChange,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction

  const revision = yield* Schema.decodeEffect(NewOralRevision)({
    questionId,
    revisionId: yield* uuid,
    changeKind,
    body: paragraphs('Revised oral exam question'),
    answer: paragraphs('Revised oral exam answer'),
    references: [],
  })

  yield* transaction.run(learningContentRepository.publishOralRevision(revision))

  return revision
})

export const withdrawOralExamQuestion = Effect.fnUntraced(function* (revisionId: OralRevisionId) {
  const learningContentRepository = yield* LearningContentRepository

  const withdrawal = yield* Schema.decodeEffect(OralRevisionWithdrawal)({
    revisionId,
    reason: 'Test-only fault in the oral answer',
  })

  yield* learningContentRepository.withdrawOralRevision(withdrawal)
})

export const addOralExamCheck = Effect.fnUntraced(function* (
  question: { readonly id: OralQuestionId; readonly revisionId: OralRevisionId },
  format: KnowledgeCheckFormat = 'single_choice',
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const right = yield* uuid
  const wrong = yield* uuid

  const check = yield* Schema.decodeEffect(NewOralKnowledgeCheck)({
    id: yield* uuid,
    revisionId: yield* uuid,
    questionId: question.id,
    oralRevisionId: question.revisionId,
    format,
    prompt: 'Oral exam check',
    options:
      format === 'true_false'
        ? [
            { id: right, text: 'Prawda', isCorrect: true },
            { id: wrong, text: 'Fałsz', isCorrect: false },
          ]
        : [
            { id: right, text: 'Right', isCorrect: true },
            { id: wrong, text: 'Wrong', isCorrect: false },
            { id: yield* uuid, text: 'Also wrong', isCorrect: false },
          ],
    explanation: paragraphs('Oral exam explanation'),
    published: true,
  })

  yield* transaction.run(learningContentRepository.createKnowledgeCheck(check))

  return {
    revisionId: check.revisionId,
    rightOptionId: OralKnowledgeCheckOptionId.make(right),
    wrongOptionId: OralKnowledgeCheckOptionId.make(wrong),
  }
})

export const reportOralExamQuestion = Effect.fnUntraced(function* (
  questionId: OralQuestionId,
  districtChamberId: string,
) {
  const learningContentRepository = yield* LearningContentRepository

  const link = yield* Schema.decodeEffect(RegionalQuestionLink)({
    questionId,
    districtChamberId,
    sourceKind: 'recollection',
    recordedAt: '2026-06-12T10:00:00.000Z',
  })

  yield* learningContentRepository.linkOralQuestionToChamber(link)
})
