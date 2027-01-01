import { Schema } from 'effect'
import { importanceValues } from '~domain/modules/learning-content/question-draft.js'

export const importancePriority = 'importance'
export const popularityPriority = 'popularity'
export const oldestPriority = 'oldest'
export const priorityValues = [importancePriority, popularityPriority, oldestPriority] as const
export const EditorialPriority = Schema.Literals(priorityValues)
export const doubtfulImportance = 'doubtful'
export const editorialImportanceValues = [...importanceValues, doubtfulImportance] as const
export const EditorialImportance = Schema.Literals(editorialImportanceValues)
