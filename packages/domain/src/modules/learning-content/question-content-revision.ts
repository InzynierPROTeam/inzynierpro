import { Schema } from 'effect'

export const writtenQuestionRevision = 'written_question'
export const oralQuestionRevision = 'oral_question'
export const knowledgeCheckRevision = 'knowledge_check'

export const questionContentRevisionKindValues = [
  writtenQuestionRevision,
  oralQuestionRevision,
  knowledgeCheckRevision,
] as const

export const QuestionContentRevisionKind = Schema.Literals(questionContentRevisionKindValues)

export type QuestionContentRevisionKind = typeof QuestionContentRevisionKind.Type
