import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  initialRevision,
  type RevisionChangeKind,
} from '@inzpro/domain/modules/learning-content/question-revision'
import {
  QuestionCount,
  ReferenceDocumentCode,
  ReferenceDocumentId,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { paragraphs, type RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/database/Transaction.js'
import { commands } from '~backend/layers.js'
import { XpLedgerRepository } from '~backend/modules/gamification/application/ports/XpLedgerRepository.js'
import type { XpPeriod } from '~backend/modules/gamification/domain/XpAward.js'
import { attachPathDocument } from '~backend/modules/learning-content/application/AttachPathDocumentCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import { WrittenEditingService } from '~backend/modules/learning-content/application/WrittenEditingService.js'
import {
  NewQuestion,
  type NewQuestionReference,
  NewQuestionRevision,
  QuestionRevisionWithdrawal,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import {
  type ExamBlueprintDraft,
  ExamBlueprintPublication,
} from '~backend/modules/mock-exams/public.js'
import * as ArchivePathCommand from '~backend/modules/preparation/application/ArchivePathCommand.js'
import { QualificationCatalogueReader } from '~backend/modules/qualifications/application/ports/QualificationCatalogueReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'

import { onTestDatabase } from './OnTestDatabase.js'

export const examRuntime = onTestDatabase(
  Layer.mergeAll(commands, S3FileStorage.layer, MockExams.queues).pipe(
    Layer.provideMerge(jobQueueStoreLayer({ pollInterval: '50 millis' })),
  ),
)

export const examConfiguration = Schema.decodeSync(CompleteOnboardingPayload)({
  specializationId: '60000000-0000-7000-8000-000000000001',
  qualificationKindId: '70000000-0000-7000-8000-000000000003',
  qualificationScopeId: '80000000-0000-7000-8000-000000000002',
  accessScope: 'written',
  examSessionId: '90000000-0000-7000-8000-000000000001',
  oralExamDate: null,
})

export const otherExamConfiguration = {
  ...examConfiguration,
  specializationId: SpecializationId.make('60000000-0000-7000-8000-000000000004'),
}

export const examlessConfiguration = {
  ...examConfiguration,
  specializationId: SpecializationId.make('60000000-0000-7000-8000-000000000002'),
  qualificationKindId: QualificationKindId.make('70000000-0000-7000-8000-000000000002'),
  examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000002'),
}

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

export const pathOf = Effect.fnUntraced(function* (configuration: typeof examConfiguration) {
  const qualificationCatalogueReader = yield* QualificationCatalogueReader
  const path = yield* qualificationCatalogueReader.resolve(configuration)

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
  {
    published = true,
    explanation = paragraphs('Because A'),
    references = [],
  }: {
    readonly published?: boolean
    readonly explanation?: typeof RichContent.Encoded
    readonly references?: ReadonlyArray<typeof NewQuestionReference.Encoded>
  } = {},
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
    explanation,
    references,
    published,
  })

  yield* transaction.run(learningContentRepository.createQuestion(question, initialRevision))

  return question
})

export const publishBlueprintVersion = Effect.fnUntraced(function* (
  blueprintId: ExamBlueprintId,
  draft: ExamBlueprintDraft,
) {
  const transaction = yield* Transaction
  const examBlueprintPublication = yield* ExamBlueprintPublication

  return yield* transaction.run(examBlueprintPublication.publishVersion(blueprintId, draft))
})

export const assignBlueprint = Effect.fnUntraced(function* (
  blueprintId: ExamBlueprintId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const examBlueprintPublication = yield* ExamBlueprintPublication

  yield* transaction.run(examBlueprintPublication.assign(blueprintId, pathId))
})

export const publishExam = Effect.fnUntraced(function* (exam: {
  readonly sections: ReadonlyArray<{ readonly drawn: number; readonly eligible?: number }>
  readonly passThreshold: number
  readonly configuration?: typeof examConfiguration
}) {
  const pathId = yield* pathOf(exam.configuration ?? examConfiguration)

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

export const publishExamRevision = Effect.fnUntraced(function* (
  questionId: WrittenQuestionId,
  changeKind: RevisionChangeKind,
) {
  const learningContentRepository = yield* LearningContentRepository
  const transaction = yield* Transaction
  const revisionId = yield* uuid

  const answers = yield* Effect.forEach(['D', 'E', 'F'], text =>
    Effect.map(uuid, id => ({
      id,
      questionRevisionId: revisionId,
      text,
      isCorrect: text === 'D',
    })),
  )

  const revision = yield* Schema.decodeEffect(NewQuestionRevision)({
    questionId,
    revisionId,
    changeKind,
    body: 'Revised exam question',
    answers,
    explanation: paragraphs('Because D'),
    references: [],
  })

  yield* transaction.run(learningContentRepository.publishRevision(revision))

  return revision
})

export const attachExamQuestion = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  questionId: WrittenQuestionId,
) {
  const learningContentRepository = yield* LearningContentRepository

  yield* attachPathDocument(pathId, documentId)
  yield* learningContentRepository.attachQuestion(pathId, documentId, questionId)
})

export const takeQuestionOffPaths = Effect.fnUntraced(function* (
  question: Parameters<
    WrittenEditingService['Service']['changeWrittenQuestionPaths']
  >[0]['question'],
  actorId: UserId,
) {
  const transaction = yield* Transaction
  const writtenEditingService = yield* WrittenEditingService

  yield* transaction.run(
    writtenEditingService.changeWrittenQuestionPaths({ question, actorId, pathIds: [] }),
  )
})

export const archiveExamPath = (userId: UserId, pathId: QualificationPathId) =>
  ArchivePathCommand.execute({ userId, pathId })

export const xpTotalsOf = (userId: UserId, periods: ReadonlyArray<XpPeriod>) =>
  XpLedgerRepository.use(xpLedgerRepository =>
    Effect.forEach(periods, period =>
      Effect.map(xpLedgerRepository.periodTotal(userId, period), Option.getOrThrow),
    ),
  )
