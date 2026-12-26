import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { StudySessionKind } from '@inzpro/domain/modules/learning/study-session'
import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Data, type DateTime, type Option } from 'effect'
import type { LearningRoundNumber } from '~backend/modules/learning/public.js'

export type AnswerAssistance = 'none' | 'note' | 'explanation'

export type AnswerFact = Data.TaggedEnum<{
  Written: {
    readonly questionId: WrittenQuestionId
    readonly isCorrect: boolean
    readonly assistance: AnswerAssistance
    readonly isDueReview: boolean
    readonly answeredAt: DateTime.Utc
  }
  OralSelfAssessment: {
    readonly questionId: OralQuestionId
    readonly answeredAt: DateTime.Utc
  }
  QuizCheck: {
    readonly quizId: OralSessionQuizId
    readonly position: OralQuizCheckPosition
    readonly isCorrect: boolean
    readonly answeredAt: DateTime.Utc
  }
  ExamAnswer: {
    readonly questionId: WrittenQuestionId
    readonly isCorrect: boolean
    readonly answeredAt: DateTime.Utc
  }
}>

export const AnswerFact = Data.taggedEnum<AnswerFact>()

export type LearningAchievement = Data.TaggedEnum<{
  FinishedSession: { readonly part: ExamPart; readonly kind: StudySessionKind }
  PerfectWrittenSession: {}
  CompletedDailyPlan: {}
  CompletedTopic: {}
  CompletedOralQuiz: {}
  PerfectOralQuiz: {}
  PerfectMockExam: {}
  PassedMockExamWithoutPause: {}
  PassedFiveMockExams: {}
  GaveExamFeedback: { readonly part: ExamPart }
}>

export const LearningAchievement = Data.taggedEnum<LearningAchievement>()

export type CompletedRound = { readonly part: ExamPart; readonly round: LearningRoundNumber }

export type FinishedFullExam = { readonly attemptId: MockExamAttemptId; readonly passed: boolean }

export type LearningActivity = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly examSessionId: ExamSessionId
  readonly occurredAt: DateTime.Utc
  readonly answers: ReadonlyArray<AnswerFact>
  readonly completedRounds: ReadonlyArray<CompletedRound>
  readonly finishedExam: Option.Option<FinishedFullExam>
  readonly achievements: ReadonlyArray<LearningAchievement>
}
