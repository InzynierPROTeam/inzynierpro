import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

import {
  draftQuestionFilter,
  hasDistinctAnswers,
  publishedQuestionState,
  withdrawnQuestionState,
} from './question-draft.js'

export const OralKnowledgeCheckId = Uuid.pipe(Schema.brand('OralKnowledgeCheckId'))

export type OralKnowledgeCheckId = typeof OralKnowledgeCheckId.Type

export const OralKnowledgeCheckRevisionId = Uuid.pipe(Schema.brand('OralKnowledgeCheckRevisionId'))

export type OralKnowledgeCheckRevisionId = typeof OralKnowledgeCheckRevisionId.Type

export const OralKnowledgeCheckOptionId = Uuid.pipe(Schema.brand('OralKnowledgeCheckOptionId'))

export type OralKnowledgeCheckOptionId = typeof OralKnowledgeCheckOptionId.Type

export const singleChoiceFormat = 'single_choice'
export const trueFalseFormat = 'true_false'
export const multipleChoiceFormat = 'multiple_choice'

export const knowledgeCheckFormatValues = [
  singleChoiceFormat,
  trueFalseFormat,
  multipleChoiceFormat,
] as const

export const KnowledgeCheckFormat = Schema.Literals(knowledgeCheckFormatValues)

export type KnowledgeCheckFormat = typeof KnowledgeCheckFormat.Type

export const allowsSeveralOptions = (format: KnowledgeCheckFormat): boolean =>
  format === multipleChoiceFormat

export const knowledgeCheckOptionCounts = {
  [singleChoiceFormat]: 3,
  [trueFalseFormat]: 2,
  [multipleChoiceFormat]: 4,
} as const satisfies Record<KnowledgeCheckFormat, number>

export const hasFormatOptionCount = (format: KnowledgeCheckFormat, optionCount: number): boolean =>
  optionCount === knowledgeCheckOptionCounts[format]

export const trueFalseCheckOptions = (isTrue: boolean) => [
  { text: 'Prawda', isCorrect: isTrue },
  { text: 'Fałsz', isCorrect: !isTrue },
]

export const isTrueCorrect = (options: ReadonlyArray<{ readonly isCorrect: boolean }>): boolean =>
  options[0]?.isCorrect === true

export const hasValidCorrectOptionCount = (
  format: KnowledgeCheckFormat,
  options: ReadonlyArray<{ readonly isCorrect: boolean }>,
): boolean => {
  const correctCount = options.filter(option => option.isCorrect).length

  return allowsSeveralOptions(format) ? correctCount >= 1 : correctCount === 1
}

export const hasValidKnowledgeCheckOptions = (
  format: KnowledgeCheckFormat,
  options: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>,
): boolean =>
  hasFormatOptionCount(format, options.length) &&
  hasDistinctAnswers(options) &&
  hasValidCorrectOptionCount(format, options)

export const knowledgeCheckStateFilterValues = [
  draftQuestionFilter,
  publishedQuestionState,
  withdrawnQuestionState,
] as const

export const KnowledgeCheckStateFilter = Schema.Literals(knowledgeCheckStateFilterValues)

export type KnowledgeCheckStateFilter = typeof KnowledgeCheckStateFilter.Type

export const reapprovalRequired = 'required'

export const reapprovalFilterValues = [reapprovalRequired] as const

export const ReapprovalFilter = Schema.Literals(reapprovalFilterValues)

export type ReapprovalFilter = typeof ReapprovalFilter.Type
