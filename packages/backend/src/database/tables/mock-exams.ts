import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { Percent } from '@inzpro/domain/common/percent'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { StatisticCount } from '@inzpro/domain/modules/learning/statistics'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  AttemptQuestionVersion,
  ExamActiveSeconds,
  ExamPauseCount,
  MockExamAttemptId,
  MockExamAttemptStatus,
  MockExamEndReason,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { nullableJsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class ExamBlueprintsRow extends Model.Class<ExamBlueprintsRow>(
  'backend/database/ExamBlueprintsRow',
)({
  id: ExamBlueprintId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamBlueprintPathsRow extends Model.Class<ExamBlueprintPathsRow>(
  'backend/database/ExamBlueprintPathsRow',
)({
  qualificationPathId: QualificationPathId,
  blueprintId: ExamBlueprintId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamBlueprintVersionsRow extends Model.Class<ExamBlueprintVersionsRow>(
  'backend/database/ExamBlueprintVersionsRow',
)({
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
  durationMinutes: ExamDurationMinutes,
  passThreshold: QuestionCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamBlueprintSectionsRow extends Model.Class<ExamBlueprintSectionsRow>(
  'backend/database/ExamBlueprintSectionsRow',
)({
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
  position: ExamSectionPosition,
  name: ExamSectionName,
  questionCount: QuestionCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamBlueprintSectionDocumentsRow extends Model.Class<ExamBlueprintSectionDocumentsRow>(
  'backend/database/ExamBlueprintSectionDocumentsRow',
)({
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
  sectionPosition: ExamSectionPosition,
  documentId: ReferenceDocumentId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamAttemptsRow extends Model.Class<MockExamAttemptsRow>(
  'backend/database/MockExamAttemptsRow',
)({
  id: Model.GeneratedByDb(MockExamAttemptId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  userExamGoalVersion: UserExamGoalVersion,
  retryOf: Model.FieldOption(MockExamAttemptId),
  earnedXp: LearningXp,
  status: MockExamAttemptStatus,
  startedAt: DateTimeUtc,
  finishedAt: Model.FieldOption(DateTimeUtc),
  endReason: Model.FieldOption(MockExamEndReason),
  correctCount: Model.FieldOption(QuestionCount),
  incorrectCount: Model.FieldOption(QuestionCount),
  unansweredCount: Model.FieldOption(QuestionCount),
  percent: Model.FieldOption(Percent),
  passed: Model.FieldOption(Schema.Boolean),
  activeSeconds: Model.FieldOption(ExamActiveSeconds),
  pauseCount: Model.FieldOption(ExamPauseCount),
  pauseSeconds: Model.FieldOption(ExamActiveSeconds),
  grantedBadges: nullableJsonColumn(
    Schema.Array(Schema.Struct({ code: BadgeCode, xp: LearningXp })),
  ),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamAttemptQuestionsRow extends Model.Class<MockExamAttemptQuestionsRow>(
  'backend/database/MockExamAttemptQuestionsRow',
)({
  attemptId: MockExamAttemptId,
  position: AttemptQuestionPosition,
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  sectionPosition: ExamSectionPosition,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  selectedAnswerId: Model.FieldOption(QuestionAnswerId),
  answeredAt: Model.FieldOption(DateTimeUtc),
  scoredWithdrawn: Model.FieldOption(Schema.Boolean),
  isFlagged: Schema.Boolean,
  version: AttemptQuestionVersion,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamAttemptAnswerOptionsRow extends Model.Class<MockExamAttemptAnswerOptionsRow>(
  'backend/database/MockExamAttemptAnswerOptionsRow',
)({
  attemptId: MockExamAttemptId,
  position: Schema.Int,
  questionRevisionId: QuestionRevisionId,
  optionPosition: Schema.Int,
  questionAnswerId: QuestionAnswerId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamAttemptPausesRow extends Model.Class<MockExamAttemptPausesRow>(
  'backend/database/MockExamAttemptPausesRow',
)({
  id: Model.GeneratedByDb(Uuid),
  attemptId: MockExamAttemptId,
  pausedAt: DateTimeUtc,
  endedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamAttemptSectionResultsRow extends Model.Class<MockExamAttemptSectionResultsRow>(
  'backend/database/MockExamAttemptSectionResultsRow',
)({
  attemptId: MockExamAttemptId,
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  position: ExamSectionPosition,
  questionCount: QuestionCount,
  correctCount: QuestionCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamStatisticsRow extends Model.Class<MockExamStatisticsRow>(
  'backend/database/MockExamStatisticsRow',
)({
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  studyDay: DateTimeUtc,
  finishedCount: StatisticCount,
  passedCount: StatisticCount,
  activeSeconds: ExamActiveSeconds,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class MockExamScoreStatisticsRow extends Model.Class<MockExamScoreStatisticsRow>(
  'backend/database/MockExamScoreStatisticsRow',
)({
  blueprintId: ExamBlueprintId,
  blueprintVersion: ExamBlueprintVersion,
  studyDay: DateTimeUtc,
  percent: Percent,
  attemptCount: StatisticCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const examBlueprints = Table.make('exam_blueprints', ExamBlueprintsRow)

export const examBlueprintPaths = Table.make('exam_blueprint_paths', ExamBlueprintPathsRow)

export const examBlueprintVersions = Table.make('exam_blueprint_versions', ExamBlueprintVersionsRow)

export const examBlueprintSections = Table.make('exam_blueprint_sections', ExamBlueprintSectionsRow)

export const examBlueprintSectionDocuments = Table.make(
  'exam_blueprint_section_documents',
  ExamBlueprintSectionDocumentsRow,
)

export const mockExamAttempts = Table.make('mock_exam_attempts', MockExamAttemptsRow)

export const mockExamAttemptQuestions = Table.make(
  'mock_exam_attempt_questions',
  MockExamAttemptQuestionsRow,
)

export const mockExamAttemptAnswerOptions = Table.make(
  'mock_exam_attempt_answer_options',
  MockExamAttemptAnswerOptionsRow,
)

export const mockExamAttemptPauses = Table.make(
  'mock_exam_attempt_pauses',
  MockExamAttemptPausesRow,
)

export const mockExamAttemptSectionResults = Table.make(
  'mock_exam_attempt_section_results',
  MockExamAttemptSectionResultsRow,
)

export const mockExamStatistics = Table.make('mock_exam_statistics', MockExamStatisticsRow)

export const mockExamScoreStatistics = Table.make(
  'mock_exam_score_statistics',
  MockExamScoreStatisticsRow,
)
