import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  PlanPreferenceMode,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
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
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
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
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'
import { StatisticCount } from '~backend/modules/learning/domain/LearningStatisticsModel.js'
import {
  LearningEventId,
  LearningMode,
  cardStates,
  scheduleStatuses,
} from '~backend/modules/learning/domain/ReviewStateModel.js'
import { AssistanceLevel } from '~backend/modules/written-study/domain/ReviewStateModel.js'

class WrittenStudySessionsRow extends Model.Class<WrittenStudySessionsRow>(
  'api/database/WrittenStudySessionsRow',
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
  'api/database/WrittenStudySessionQuestionsRow',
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
  'api/database/WrittenStudySessionAnswerOptionsRow',
)({
  studySessionId: StudySessionId,
  position: Schema.Int,
  questionRevisionId: QuestionRevisionId,
  optionPosition: Schema.Int,
  questionAnswerId: QuestionAnswerId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenStudyAnswersRow extends Model.Class<WrittenStudyAnswersRow>(
  'api/database/WrittenStudyAnswersRow',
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
  'api/database/WrittenLearningEventsRow',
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
  'api/database/WrittenLearningRoundsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  roundNumber: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionCoverageRow extends Model.Class<WrittenQuestionCoverageRow>(
  'api/database/WrittenQuestionCoverageRow',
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
  'api/database/WrittenQuestionNotesRow',
)({
  userId: UserId,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  body: QuestionNoteText,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenFavoriteQuestionsRow extends Model.Class<WrittenFavoriteQuestionsRow>(
  'api/database/WrittenFavoriteQuestionsRow',
)({
  userId: UserId,
  questionId: WrittenQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenReviewStatesRow extends Model.Class<WrittenReviewStatesRow>(
  'api/database/WrittenReviewStatesRow',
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

class WrittenDailyPlanSettingsRow extends Model.Class<WrittenDailyPlanSettingsRow>(
  'api/database/WrittenDailyPlanSettingsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: DailyPlanSettingsVersion,
  mode: PlanPreferenceMode,
  targetDate: Model.FieldOption(DateTimeUtc),
  dailyQuestionCount: Model.FieldOption(DailyQuestionCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenDailyPlansRow extends Model.Class<WrittenDailyPlansRow>(
  'api/database/WrittenDailyPlansRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  studyDay: DateTimeUtc,
  roundNumber: LearningRoundNumber,
  targetDate: DateTimeUtc,
  remainingQuestionCount: QuestionCount,
  targetQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
  planSettingsVersion: DailyPlanSettingsVersion,
  roundCompletedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionStatisticsRow extends Model.Class<WrittenQuestionStatisticsRow>(
  'api/database/WrittenQuestionStatisticsRow',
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
  'api/database/WrittenAnswerOptionStatisticsRow',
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

export const writtenDailyPlanSettings = Table.make(
  'written_daily_plan_settings',
  WrittenDailyPlanSettingsRow,
)

export const writtenDailyPlans = Table.make('written_daily_plans', WrittenDailyPlansRow)

export const writtenQuestionStatistics = Table.make(
  'written_question_statistics',
  WrittenQuestionStatisticsRow,
)

export const writtenAnswerOptionStatistics = Table.make(
  'written_answer_option_statistics',
  WrittenAnswerOptionStatisticsRow,
)
