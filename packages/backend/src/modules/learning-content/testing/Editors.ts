import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { section } from '~backend/modules/sources/testing/SourceSamples.js'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import {
  addExamDocument,
  examConfiguration,
  examRuntime,
  pathOf,
} from '~backend/testing/ExamContent.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import { LearningContentRepository } from './LearningContentFixtureWrites.js'

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

export const editingRuntime = examRuntime

export const editorialAccess = {
  role: staffRole,
  permissions: [contentEditPermission, contentVerifyPermission, contentPublishPermission],
} satisfies UserAccess

export const editor = staffVisitor(editorialAccess)

export const pathWithDocument = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)

  return { pathId, documentId }
})

export const defaultPath = pathOf(examConfiguration)

export const classificationFor = (pathId: QualificationPathId) =>
  ({
    difficulty: 2,
    importance: [{ pathId, importance: 'standard' }],
    drawing: false,
    calculation: false,
    experience: false,
  }) as const

export const writtenContent = (body: string) => ({
  body,
  answers: [
    { text: 'A', isCorrect: true },
    { text: 'B', isCorrect: false },
    { text: 'C', isCorrect: false },
  ],
  explanation: paragraphs('Wyjaśnienie.'),
  references: [],
})

export const oralContent = (body: string) => ({
  body: paragraphs(body),
  answer: paragraphs('Odpowiedź.'),
  references: [],
})

export const expertCheck = {
  kind: 'expert',
  reasoning: 'Sprawdzone na podstawie wiedzy eksperckiej.',
} as const

export const citedAddress = DocumentSectionAddress.make('art:1')

export const citedSubunitAddress = DocumentSectionAddress.make('art:1/ust:1')

export const citedUnit = Effect.fnUntraced(function* (pathId: QualificationPathId) {
  const code = ReferenceDocumentCode.make(`cited-${yield* uuid}`)
  const documentId = yield* SourceWorld.storedDocument(code)
  const editionId = yield* SourceWorld.storedEdition(documentId, { availability: 'full_content' })

  yield* SourceWorld.storedSections(editionId, [
    section(citedAddress),
    section(citedSubunitAddress, { parent: citedAddress }),
    section('art:2'),
  ])
  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)
  yield* SourceFixtures.attachPathDocument(pathId, documentId)

  return { documentId, editionId, code }
})

export const oralCategoryOn = Effect.fnUntraced(function* (pathId: QualificationPathId) {
  const learningContentRepository = yield* LearningContentRepository
  const id = OralQuestionCategoryId.make(yield* uuid)

  yield* learningContentRepository.createOralCategory({ id, name: `Category ${id}` })

  const position = yield* learningContentRepository.nextOralCategoryPosition(pathId)

  yield* learningContentRepository.attachOralCategory(pathId, id, position)

  return id
})

export const knowledgeCheckContent = (prompt: string) => ({
  format: 'true_false' as const,
  prompt,
  options: [
    { text: 'Prawda', isCorrect: true },
    { text: 'Fałsz', isCorrect: false },
  ],
  explanation: paragraphs('Wyjaśnienie.'),
})
