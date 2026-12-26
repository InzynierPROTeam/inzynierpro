import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type {
  KnowledgeCheckFormat,
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

export type KnowledgeCheckCandidate = {
  readonly questionId: OralQuestionId
  readonly sessionPosition: SessionQuestionPosition
  readonly oralRevisionId: OralRevisionId
  readonly knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId
  readonly format: KnowledgeCheckFormat
  readonly prompt: string
  readonly optionIds: ReadonlyArray<OralKnowledgeCheckOptionId>
}

export type NewSessionQuiz = {
  readonly sessionId: OralStudySessionId
  readonly checks: ReadonlyArray<KnowledgeCheckCandidate>
}

export type QuizCheckOption = {
  readonly id: OralKnowledgeCheckOptionId
  readonly text: string
  readonly isCorrect: boolean
}

export type QuizAnswer = {
  readonly selectedOptionIds: ReadonlyArray<OralKnowledgeCheckOptionId>
  readonly isCorrect: boolean
  readonly answeredAt: DateTimeUtc
}

export type QuizCheck = {
  readonly quizId: OralSessionQuizId
  readonly position: OralQuizCheckPosition
  readonly questionId: OralQuestionId
  readonly oralRevisionId: OralRevisionId
  readonly knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId
  readonly format: KnowledgeCheckFormat
  readonly prompt: string
  readonly explanation: RichContent
  readonly options: ReadonlyArray<QuizCheckOption>
  readonly isWithdrawn: boolean
  readonly answer: Option.Option<QuizAnswer>
}

export type SessionQuiz = {
  readonly id: OralSessionQuizId
  readonly sessionId: OralStudySessionId
  readonly checkCount: QuestionCount
  readonly answerableCount: QuestionCount
  readonly answeredCount: QuestionCount
  readonly formats: ReadonlyArray<KnowledgeCheckFormat>
}

export type SessionQuizState = {
  readonly quiz: Option.Option<SessionQuiz>
  readonly availableFormats: ReadonlyArray<KnowledgeCheckFormat>
}
