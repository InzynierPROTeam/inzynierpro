import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  PlanPreferenceMode,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import {
  SessionQuestionPosition,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { OralSessionQuizId } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import {
  OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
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

class OralStudySessionsRow extends Model.Class<OralStudySessionsRow>(
  'api/database/OralStudySessionsRow',
)({
  id: Model.GeneratedByDb(OralStudySessionId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  kind: StudySessionKind,
  categoryId: Model.FieldOption(OralQuestionCategoryId),
  userExamGoalVersion: UserExamGoalVersion,
  questionCount: Schema.Int,
  currentPosition: Schema.Int,
  endedAt: Model.FieldOption(DateTimeUtc),
  lastActivityAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralStudySessionQuestionsRow extends Model.Class<OralStudySessionQuestionsRow>(
  'api/database/OralStudySessionQuestionsRow',
)({
  studySessionId: OralStudySessionId,
  position: SessionQuestionPosition,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralStudySelfAssessmentsRow extends Model.Class<OralStudySelfAssessmentsRow>(
  'api/database/OralStudySelfAssessmentsRow',
)({
  studySessionId: OralStudySessionId,
  position: Schema.Int,
  oralRevisionId: OralRevisionId,
  earnedXp: Schema.Int,
  selfAssessment: OralSelfAssessment,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralLearningEventsRow extends Model.Class<OralLearningEventsRow>(
  'api/database/OralLearningEventsRow',
)({
  id: Model.GeneratedByDb(LearningEventId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  userExamGoalVersion: UserExamGoalVersion,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  mode: LearningMode,
  selfAssessment: OralSelfAssessment,
  answeredAt: DateTimeUtc,
  studySessionId: OralStudySessionId,
  position: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralLearningRoundsRow extends Model.Class<OralLearningRoundsRow>(
  'api/database/OralLearningRoundsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  roundNumber: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralQuestionCoverageRow extends Model.Class<OralQuestionCoverageRow>(
  'api/database/OralQuestionCoverageRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  roundNumber: Schema.Int,
  coveredAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralQuestionNotesRow extends Model.Class<OralQuestionNotesRow>(
  'api/database/OralQuestionNotesRow',
)({
  userId: UserId,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  body: QuestionNoteText,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralFavoriteQuestionsRow extends Model.Class<OralFavoriteQuestionsRow>(
  'api/database/OralFavoriteQuestionsRow',
)({
  userId: UserId,
  questionId: OralQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralReviewStatesRow extends Model.Class<OralReviewStatesRow>(
  'api/database/OralReviewStatesRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  questionId: OralQuestionId,
  substantiveRevisionId: OralRevisionId,
  learningEventId: Model.FieldOption(Uuid),
  quizId: Model.FieldOption(OralSessionQuizId),
  quizPosition: Model.FieldOption(Schema.Int),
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

class OralDailyPlanSettingsRow extends Model.Class<OralDailyPlanSettingsRow>(
  'api/database/OralDailyPlanSettingsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: DailyPlanSettingsVersion,
  mode: PlanPreferenceMode,
  targetDate: Model.FieldOption(DateTimeUtc),
  dailyQuestionCount: Model.FieldOption(DailyQuestionCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralDailyPlansRow extends Model.Class<OralDailyPlansRow>('api/database/OralDailyPlansRow')({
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

class OralSessionQuizzesRow extends Model.Class<OralSessionQuizzesRow>(
  'api/database/OralSessionQuizzesRow',
)({
  id: Model.GeneratedByDb(OralSessionQuizId),
  studySessionId: OralStudySessionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSessionQuizChecksRow extends Model.Class<OralSessionQuizChecksRow>(
  'api/database/OralSessionQuizChecksRow',
)({
  quizId: OralSessionQuizId,
  position: Schema.Int,
  studySessionId: OralStudySessionId,
  sessionPosition: Schema.Int,
  oralRevisionId: OralRevisionId,
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSessionQuizOptionsRow extends Model.Class<OralSessionQuizOptionsRow>(
  'api/database/OralSessionQuizOptionsRow',
)({
  quizId: OralSessionQuizId,
  position: Schema.Int,
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  optionPosition: Schema.Int,
  optionId: OralKnowledgeCheckOptionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSessionQuizAnswersRow extends Model.Class<OralSessionQuizAnswersRow>(
  'api/database/OralSessionQuizAnswersRow',
)({
  quizId: OralSessionQuizId,
  position: Schema.Int,
  earnedXp: Schema.Int,
  isCorrect: Schema.Boolean,
  answeredAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSessionQuizAnswerOptionsRow extends Model.Class<OralSessionQuizAnswerOptionsRow>(
  'api/database/OralSessionQuizAnswerOptionsRow',
)({
  quizId: OralSessionQuizId,
  position: Schema.Int,
  optionId: OralKnowledgeCheckOptionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSelfAssessmentStatisticsRow extends Model.Class<OralSelfAssessmentStatisticsRow>(
  'api/database/OralSelfAssessmentStatisticsRow',
)({
  oralRevisionId: OralRevisionId,
  studyDay: DateTimeUtc,
  selfAssessment: OralSelfAssessment,
  assessmentCount: StatisticCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralKnowledgeCheckStatisticsRow extends Model.Class<OralKnowledgeCheckStatisticsRow>(
  'api/database/OralKnowledgeCheckStatisticsRow',
)({
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  studyDay: DateTimeUtc,
  answerCount: StatisticCount,
  correctCount: StatisticCount,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const oralStudySessions = Table.make('oral_study_sessions', OralStudySessionsRow)

export const oralStudySessionQuestions = Table.make(
  'oral_study_session_questions',
  OralStudySessionQuestionsRow,
)

export const oralStudySelfAssessments = Table.make(
  'oral_study_self_assessments',
  OralStudySelfAssessmentsRow,
)

export const oralLearningEvents = Table.make('oral_learning_events', OralLearningEventsRow)

export const oralLearningRounds = Table.make('oral_learning_rounds', OralLearningRoundsRow)

export const oralQuestionCoverage = Table.make('oral_question_coverage', OralQuestionCoverageRow)

export const oralQuestionNotes = Table.make('oral_question_notes', OralQuestionNotesRow)

export const oralFavoriteQuestions = Table.make('oral_favorite_questions', OralFavoriteQuestionsRow)

export const oralReviewStates = Table.make('oral_review_states', OralReviewStatesRow)

export const oralDailyPlanSettings = Table.make(
  'oral_daily_plan_settings',
  OralDailyPlanSettingsRow,
)

export const oralDailyPlans = Table.make('oral_daily_plans', OralDailyPlansRow)

export const oralSessionQuizzes = Table.make('oral_session_quizzes', OralSessionQuizzesRow)

export const oralSessionQuizChecks = Table.make(
  'oral_session_quiz_checks',
  OralSessionQuizChecksRow,
)

export const oralSessionQuizOptions = Table.make(
  'oral_session_quiz_options',
  OralSessionQuizOptionsRow,
)

export const oralSessionQuizAnswers = Table.make(
  'oral_session_quiz_answers',
  OralSessionQuizAnswersRow,
)

export const oralSessionQuizAnswerOptions = Table.make(
  'oral_session_quiz_answer_options',
  OralSessionQuizAnswerOptionsRow,
)

export const oralSelfAssessmentStatistics = Table.make(
  'oral_self_assessment_statistics',
  OralSelfAssessmentStatisticsRow,
)

export const oralKnowledgeCheckStatistics = Table.make(
  'oral_knowledge_check_statistics',
  OralKnowledgeCheckStatisticsRow,
)
