import {
  allowsSeveralOptions,
  type KnowledgeCheckFormat,
  type OralKnowledgeCheckOptionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralQuizCheckLimit } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

export const drawKnowledgeChecks = <Check extends { readonly questionId: OralQuestionId }>(
  shuffled: ReadonlyArray<Check>,
  limit: number,
): ReadonlyArray<Check> => {
  const groups = [...Map.groupBy(shuffled, candidate => candidate.questionId).values()]
  const rounds = Math.max(0, ...groups.map(group => group.length))

  return Array.from({ length: rounds }, (_, round) =>
    groups.flatMap(group => group.slice(round, round + 1)),
  )
    .flat()
    .slice(0, limit)
}

type CheckOption = { readonly id: OralKnowledgeCheckOptionId; readonly isCorrect: boolean }

export const isAllowedSelection = (
  format: KnowledgeCheckFormat,
  options: ReadonlyArray<CheckOption>,
  selected: ReadonlyArray<OralKnowledgeCheckOptionId>,
): boolean => {
  const optionIds = new Set(options.map(option => option.id))
  const distinct = new Set(selected)

  return (
    distinct.size === selected.length &&
    selected.every(id => optionIds.has(id)) &&
    (allowsSeveralOptions(format) ? selected.length >= 1 : selected.length === 1)
  )
}

export const isCorrectSelection = (
  options: ReadonlyArray<CheckOption>,
  selected: ReadonlyArray<OralKnowledgeCheckOptionId>,
): boolean => {
  const chosen = new Set(selected)

  return options.every(option => option.isCorrect === chosen.has(option.id))
}

export const completionAchievements = (quiz: {
  readonly answerableCount: number
  readonly answeredCount: number
  readonly hasIncorrectAnswer: boolean
}): ReadonlyArray<LearningAchievement> => {
  if (quiz.answeredCount !== quiz.answerableCount) {
    return []
  }

  return [
    LearningAchievement.CompletedOralQuiz(),
    ...(quiz.answeredCount >= oralQuizCheckLimit && !quiz.hasIncorrectAnswer
      ? [LearningAchievement.PerfectOralQuiz()]
      : []),
  ]
}
