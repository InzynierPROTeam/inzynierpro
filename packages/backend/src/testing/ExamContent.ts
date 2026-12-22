import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  QuestionCount,
  ReferenceDocumentCode,
  ReferenceDocumentId,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { commands } from '~backend/layers.js'
import { attachPathDocument } from '~backend/modules/learning-content/application/AttachPathDocumentCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import {
  NewQuestion,
  QuestionRevisionWithdrawal,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { assignBlueprint, publishBlueprintVersion } from '~backend/modules/mock-exams/public.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'

import { onTestDatabase } from './OnTestDatabase.js'

export const examRuntime = onTestDatabase(Layer.merge(commands, S3FileStorage.layer))

export const examConfiguration = Schema.decodeSync(CompleteOnboardingPayload)({
  specializationId: '60000000-0000-7000-8000-000000000001',
  qualificationKindId: '70000000-0000-7000-8000-000000000003',
  qualificationScopeId: '80000000-0000-7000-8000-000000000002',
  accessScope: 'written',
  examSessionId: '90000000-0000-7000-8000-000000000001',
  oralExamDate: null,
})

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

const examPath = Effect.gen(function* () {
  const qualificationPathsReader = yield* QualificationPathsReader
  const path = yield* qualificationPathsReader.resolve(examConfiguration)

  return Option.getOrThrow(path).id
})

export const addExamDocument = Effect.fnUntraced(function* (pathId: QualificationPathId) {
  const learningContentRepository = yield* LearningContentRepository
  const id = ReferenceDocumentId.make(yield* uuid)

  yield* learningContentRepository.createDocument({
    id,
    kind: statuteDocument,
    code: ReferenceDocumentCode.make(`test-${id}`),
    abbreviation: 'TEST',
    title: `Exam document ${id}`,
    description: Option.none(),
  })
  yield* attachPathDocument(pathId, id)

  return id
})

export const addExamQuestion = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const revisionId = yield* uuid

  const answers = yield* Effect.forEach(['A', 'B', 'C'], text =>
    Effect.map(uuid, id => ({
      id,
      questionRevisionId: revisionId,
      text,
      isCorrect: text === 'A',
    })),
  )

  const question = yield* Schema.decodeEffect(NewQuestion)({
    id: yield* uuid,
    revisionId,
    documentId,
    qualificationPathId: pathId,
    body: 'Exam question',
    answers,
    explanation: paragraphs('Because A'),
    references: [],
    published: true,
  })

  yield* transaction.run(learningContentRepository.createQuestion(question, initialRevision))

  return question
})

export const publishExam = Effect.fnUntraced(function* (exam: {
  readonly sections: ReadonlyArray<{ readonly drawn: number; readonly eligible?: number }>
  readonly passThreshold: number
}) {
  const pathId = yield* examPath

  const sections = yield* Effect.forEach(exam.sections, ({ drawn, eligible = drawn }) =>
    Effect.gen(function* () {
      const documentId = yield* addExamDocument(pathId)

      const questions = yield* Effect.forEach(Array.from({ length: eligible }), () =>
        addExamQuestion(pathId, documentId),
      )

      return { drawn, documentId, questions }
    }),
  )

  const blueprintId = ExamBlueprintId.make(yield* uuid)

  const version = yield* publishBlueprintVersion(blueprintId, {
    durationMinutes: ExamDurationMinutes.make(10),
    passThreshold: QuestionCount.make(exam.passThreshold),
    sections: sections.map(({ drawn, documentId }, index) => ({
      name: ExamSectionName.make(`Section ${index + 1}`),
      questionCount: QuestionCount.make(drawn),
      documentIds: [documentId],
    })),
  })

  yield* assignBlueprint(blueprintId, pathId)

  return {
    pathId,
    blueprintId,
    version,
    sections: sections.map((section, index) => ({
      ...section,
      position: ExamSectionPosition.make(index + 1),
    })),
  }
})

export const withdrawExamQuestion = Effect.fnUntraced(function* (revisionId: QuestionRevisionId) {
  const learningContentRepository = yield* LearningContentRepository

  const withdrawal = yield* Schema.decodeEffect(QuestionRevisionWithdrawal)({
    revisionId,
    reason: 'Test-only fault in the answer key',
  })

  yield* learningContentRepository.withdrawRevision(withdrawal)
})
