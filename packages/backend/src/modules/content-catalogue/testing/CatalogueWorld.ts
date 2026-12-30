import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { LearningContentRepository } from '~backend/modules/learning-content/testing/LearningContentFixtureWrites.js'
import {
  NewOralKnowledgeCheck,
  NewOralQuestion,
  NewQuestion,
  type NewQuestionReference,
} from '~backend/modules/learning-content/testing/LearningContentModel.js'
import * as OralQuestionFixtures from '~backend/modules/learning-content/testing/OralQuestionFixtures.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as Statements from './CatalogueFixtureStatements.js'

export const newUuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Uuid.make(id)),
)

export const account = Effect.fnUntraced(function* (name: string) {
  const id = UserId.make(yield* newUuid)

  yield* Statements.insertAccount(id, name)

  return id
})

export const writtenQuestion = Effect.fnUntraced(function* (question: {
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
  readonly body: string
  readonly references?: ReadonlyArray<typeof NewQuestionReference.Encoded>
  readonly published?: boolean
}) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const revisionId = yield* newUuid

  const answers = yield* Effect.forEach(['A', 'B', 'C'], text =>
    Effect.map(newUuid, id => ({
      id,
      questionRevisionId: revisionId,
      text,
      isCorrect: text === 'A',
    })),
  )

  const created = yield* Schema.decodeEffect(NewQuestion)({
    id: yield* newUuid,
    revisionId,
    documentId: question.documentId,
    qualificationPathId: question.pathId,
    body: question.body,
    answers,
    explanation: paragraphs('Wyjaśnienie.'),
    references: question.references ?? [],
    published: question.published ?? true,
  })

  yield* transaction.run(learningContentRepository.createQuestion(created, initialRevision))

  return created
})

export const task = Effect.fnUntraced(function* (
  title: string,
  status: Parameters<typeof Statements.insertTask>[0]['status'] = 'open',
) {
  const id = yield* newUuid

  yield* Statements.insertTask({ id, title, status, priority: 'high' })

  return id
})

export const oralQuestion = Effect.fnUntraced(function* (question: {
  readonly pathId: QualificationPathId
  readonly categoryId: OralQuestionCategoryId
  readonly position: number
  readonly body: string
  readonly references?: ReadonlyArray<typeof NewQuestionReference.Encoded>
}) {
  const created = yield* Schema.decodeEffect(NewOralQuestion)({
    id: yield* newUuid,
    revisionId: yield* newUuid,
    categoryId: question.categoryId,
    position: question.position,
    qualificationPathId: question.pathId,
    body: paragraphs(question.body),
    answer: paragraphs('Odpowiedź.'),
    references: question.references ?? [],
    published: true,
  })

  yield* OralQuestionFixtures.createOralQuestion(created)

  return created
})

export const knowledgeCheck = Effect.fnUntraced(function* (
  question: Pick<NewOralQuestion, 'id' | 'revisionId'>,
  prompt: string,
  published: boolean = true,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction

  const created = yield* Schema.decodeEffect(NewOralKnowledgeCheck)({
    id: yield* newUuid,
    revisionId: yield* newUuid,
    questionId: question.id,
    oralRevisionId: question.revisionId,
    format: 'true_false',
    prompt,
    options: [
      { id: yield* newUuid, text: 'Prawda', isCorrect: true },
      { id: yield* newUuid, text: 'Fałsz', isCorrect: false },
    ],
    explanation: paragraphs('Wyjaśnienie.'),
    published,
  })

  yield* transaction.run(learningContentRepository.createKnowledgeCheck(created))

  return created
})
