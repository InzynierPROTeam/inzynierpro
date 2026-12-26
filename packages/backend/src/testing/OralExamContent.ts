import type { UserId } from '@inzpro/domain/modules/identity/user'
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
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs, type RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { changeOralQuestionPaths } from '~backend/modules/learning-content/application/QuestionPaths.js'
import { LearningContentRepository } from '~backend/modules/learning-content/testing/LearningContentFixtureWrites.js'
import {
  NewOralKnowledgeCheck,
  NewOralQuestion,
  NewOralRevision,
  OralQuestionCategory,
  OralRevisionWithdrawal,
  RegionalQuestionLink,
} from '~backend/modules/learning-content/testing/LearningContentModel.js'
import * as OralQuestionFixtures from '~backend/modules/learning-content/testing/OralQuestionFixtures.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { ContentAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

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
  {
    body = paragraphs('Oral exam question'),
    answer = paragraphs('Oral exam answer'),
    referencedDocumentId,
    published = true,
  }: {
    readonly published?: boolean
    readonly body?: typeof RichContent.Encoded
    readonly answer?: typeof RichContent.Encoded
    readonly referencedDocumentId?: ReferenceDocumentId
  } = {},
) {
  const question = yield* Schema.decodeEffect(NewOralQuestion)({
    id: yield* uuid,
    revisionId: yield* uuid,
    categoryId,
    position,
    qualificationPathId: pathId,
    body,
    answer,
    references:
      referencedDocumentId === undefined
        ? []
        : [
            {
              documentId: referencedDocumentId,
              address: null,
              page: null,
              kind: 'direct_basis',
              isCritical: false,
            },
          ],
    published,
  })

  yield* OralQuestionFixtures.createOralQuestion(question)

  return question
})

export const attachOralExamQuestion = OralQuestionFixtures.assignOralQuestion

export const takeOralQuestionOffPaths = Effect.fnUntraced(function* (
  question: Parameters<typeof changeOralQuestionPaths>[0]['question'],
  actorId: UserId,
) {
  const transaction = yield* Transaction

  yield* transaction.run(changeOralQuestionPaths({ question, actorId, pathIds: [] }))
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
  explanation: typeof RichContent.Encoded = paragraphs('Oral exam explanation'),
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
    explanation,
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
  })

  yield* learningContentRepository.linkOralQuestionToChamber(link)
})

export const shareOralExamQuestion = (
  pathId: QualificationPathId,
  question: { readonly id: OralQuestionId; readonly categoryId: OralQuestionCategoryId },
) => OralQuestionFixtures.assignOralQuestion(pathId, question)

export const addOralExamImage = Effect.fnUntraced(function* () {
  const storedFiles = yield* StoredFiles
  const fileStorage = yield* FileStorage
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  const asset = yield* Schema.decodeEffect(ContentAsset)({
    id: yield* uuid,
    storageKey: `test/${yield* uuid}.png`,
    mediaType: 'image/png',
    width: 640,
    height: 480,
    size: bytes.byteLength,
  })

  yield* fileStorage.put({ key: asset.storageKey, mediaType: asset.mediaType, body: bytes })
  yield* storedFiles.add(asset)

  const content = {
    version: 1,
    doc: {
      type: 'doc',
      content: [{ type: 'image', attrs: { assetId: asset.id, alt: 'Schody', caption: null } }],
    },
  } as const

  return { id: asset.id, content }
})
