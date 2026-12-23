import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  favoritesMode,
  type LearningMode,
  reviewMode,
  studyMode,
} from '@inzpro/domain/modules/learning/review'
import {
  favoritesStudySession,
  regularStudySession,
  reviewStudySession,
  type SessionQuestionPosition,
  type StudySessionId,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Data } from 'effect'

import type { AssistanceLevel } from './WrittenReviewPolicy.js'

export const sessionLearningModes = {
  [regularStudySession]: studyMode,
  [reviewStudySession]: reviewMode,
  [favoritesStudySession]: favoritesMode,
} satisfies Record<StudySessionKind, LearningMode>

export type EvidenceSource = Data.TaggedEnum<{
  StudySessionAnswer: {
    readonly sessionId: StudySessionId
    readonly position: SessionQuestionPosition
  }
  MockExamAnswer: {
    readonly attemptId: MockExamAttemptId
    readonly position: AttemptQuestionPosition
  }
}>

export const EvidenceSource = Data.taggedEnum<EvidenceSource>()

export type WrittenLearner = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
  readonly goalVersion: UserExamGoalVersion
}

export type AnswerEvidence = {
  readonly questionId: WrittenQuestionId
  readonly questionRevisionId: QuestionRevisionId
  readonly answerId: QuestionAnswerId
  readonly isCorrect: boolean
  readonly mode: LearningMode
  readonly assistance: AssistanceLevel
  readonly answeredAt: DateTimeUtc
  readonly source: EvidenceSource
}

export type ExamAnswerEvidenceBatch = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly goalVersion: UserExamGoalVersion
  readonly attemptId: MockExamAttemptId
  readonly answers: ReadonlyArray<{
    readonly position: AttemptQuestionPosition
    readonly questionId: WrittenQuestionId
    readonly questionRevisionId: QuestionRevisionId
    readonly answerId: QuestionAnswerId
    readonly isCorrect: boolean
    readonly answeredAt: DateTimeUtc
  }>
}
