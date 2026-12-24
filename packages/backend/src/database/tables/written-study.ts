import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  LearningEventId,
  LearningMode,
  cardStates,
  scheduleStatuses,
} from '@inzpro/domain/modules/learning/review'
import { StatisticCount } from '@inzpro/domain/modules/learning/statistics'
import {
  SessionQuestionPosition,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'
import { AssistanceLevel } from '~backend/modules/written-study/domain/WrittenReviewPolicy.js'

class WrittenStudySessionsRow extends Model.Class<WrittenStudySessionsRow>(
  'backend/database/WrittenStudySessionsRow',
)({
  id: Model.GeneratedByDb(StudySessionId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  kind: StudySessionKind,
  documentId: Model.FieldOption(ReferenceDocumentId),
  userExamGoalVersion: UserExamGoalVersion,
  questionCount: Schema.Int,
  currentPosition: Schema.Int,
  endedAt: Model.FieldOption(DateTimeUtc),
  lastActivityAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenStudySessionQuestionsRow extends Model.Class<WrittenStudySessionQuestionsRow>(
  'backend/database/WrittenStudySessionQuestionsRow',
)({
  studySessionId: StudySessionId,
  position: SessionQuestionPosition,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  explanationOpenedAt: Model.FieldOption(DateTimeUtc),
  noteOpenedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenStudySessionAnswerOptionsRow extends Model.Class<WrittenStudySessionAnswerOptionsRow>(
  'backend/database/WrittenStudySessionAnswerOptionsRow',
)({
  studySessionId: StudySessionId,
  position: Schema.Int,
  questionRevisionId: QuestionRevisionId,
  optionPosition: Schema.Int,
  questionAnswerId: QuestionAnswerId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenStudyAnswersRow extends Model.Class<WrittenStudyAnswersRow>(
  'backend/database/WrittenStudyAnswersRow',
)({
  studySessionId: StudySessionId,
  position: Schema.Int,
  questionRevisionId: QuestionRevisionId,
  questionAnswerId: QuestionAnswerId,
  isCorrect: Schema.Boolean,
  isAssisted: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenLearningEventsRow extends Model.Class<WrittenLearningEventsRow>(
  'backend/database/WrittenLearningEventsRow',
)({
  id: Model.GeneratedByDb(LearningEventId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  userExamGoalVersion: UserExamGoalVersion,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  mode: LearningMode,
  isCorrect: Schema.Boolean,
  assistance: AssistanceLevel,
  answeredAt: DateTimeUtc,
  studySessionId: Model.FieldOption(StudySessionId),
  position: Model.FieldOption(Schema.Int),
  mockExamAttemptId: Model.FieldOption(MockExamAttemptId),
  attemptPosition: Model.FieldOption(Schema.Int),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenLearningRoundsRow extends Model.Class<WrittenLearningRoundsRow>(
  'backend/database/WrittenLearningRoundsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  roundNumber: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionCoverageRow extends Model.Class<WrittenQuestionCoverageRow>(
  'backend/database/WrittenQuestionCoverageRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  roundNumber: Schema.Int,
  coveredAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionNotesRow extends Model.Class<WrittenQuestionNotesRow>(
  'backend/database/WrittenQuestionNotesRow',
)({
  userId: UserId,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  body: QuestionNoteText,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenFavoriteQuestionsRow extends Model.Class<WrittenFavoriteQuestionsRow>(
  'backend/database/WrittenFavoriteQuestionsRow',
)({
  userId: UserId,
  questionId: WrittenQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenReviewStatesRow extends Model.Class<WrittenReviewStatesRow>(
  'backend/database/WrittenReviewStatesRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  questionId: WrittenQuestionId,
  substantiveRevisionId: QuestionRevisionId,
  learningEventId: Uuid,
  rulesVersion: Schema.String,
  dueAt: DateTimeUtc,
  lastReviewAt: Model.FieldOption(DateTimeUtc),
  stability: Schema.Finite,
  stabilityFast: Schema.Finite,
  difficulty: Schema.Finite,
  state: Schema.Literals(cardStates),
  scheduleStatus: Schema.Literals(scheduleStatuses),
  reps: Schema.Int,
  lapses: Schema.Int,
  scheduledDays: Schema.Finite,
  learningStep: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionStatisticsRow extends Model.Class<WrittenQuestionStatisticsRow>(
  'backend/database/WrittenQuestionStatisticsRow',
)({
  questionRevisionId: QuestionRevisionId,
  mode: LearningMode,
  assistance: AssistanceLevel,
  studyDay: DateTimeUtc,
  answerCount: StatisticCount,
  correctCount: StatisticCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenAnswerOptionStatisticsRow extends Model.Class<WrittenAnswerOptionStatisticsRow>(
  'backend/database/WrittenAnswerOptionStatisticsRow',
)({
  questionRevisionId: QuestionRevisionId,
  questionAnswerId: QuestionAnswerId,
  mode: LearningMode,
  assistance: AssistanceLevel,
  studyDay: DateTimeUtc,
  selectionCount: StatisticCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const writtenStudySessions = Table.make('written_study_sessions', WrittenStudySessionsRow)

export const writtenStudySessionQuestions = Table.make(
  'written_study_session_questions',
  WrittenStudySessionQuestionsRow,
)

export const writtenStudySessionAnswerOptions = Table.make(
  'written_study_session_answer_options',
  WrittenStudySessionAnswerOptionsRow,
)

export const writtenStudyAnswers = Table.make('written_study_answers', WrittenStudyAnswersRow)

export const writtenLearningEvents = Table.make('written_learning_events', WrittenLearningEventsRow)

export const writtenLearningRounds = Table.make('written_learning_rounds', WrittenLearningRoundsRow)

export const writtenQuestionCoverage = Table.make(
  'written_question_coverage',
  WrittenQuestionCoverageRow,
)

export const writtenQuestionNotes = Table.make('written_question_notes', WrittenQuestionNotesRow)

export const writtenFavoriteQuestions = Table.make(
  'written_favorite_questions',
  WrittenFavoriteQuestionsRow,
)

export const writtenReviewStates = Table.make('written_review_states', WrittenReviewStatesRow)

export const writtenQuestionStatistics = Table.make(
  'written_question_statistics',
  WrittenQuestionStatisticsRow,
)

export const writtenAnswerOptionStatistics = Table.make(
  'written_answer_option_statistics',
  WrittenAnswerOptionStatisticsRow,
)
