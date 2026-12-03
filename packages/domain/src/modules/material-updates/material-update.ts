import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const MaterialUpdateId = Uuid.pipe(Schema.brand('MaterialUpdateId'))

export type MaterialUpdateId = typeof MaterialUpdateId.Type

export const updatedQuestion = 'updated'
export const newQuestion = 'new'
export const withdrawnQuestion = 'withdrawn'

export const questionChangeValues = [updatedQuestion, newQuestion, withdrawnQuestion] as const

export const QuestionChange = Schema.Literals(questionChangeValues)

export type QuestionChange = typeof QuestionChange.Type
