import type { FinishMockExamAttemptError } from '@inzpro/api-client/modules/mock-exams'
import type {
  MockExamAttempt,
  MockExamResult,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type MockExamUnavailableReason,
  noExamBlueprint,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  abandonedAttempt,
  inProgressAttempt,
  type MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { getRouteApi } from '@tanstack/react-router'
import { Predicate } from 'effect'

export const attemptReviewLimit = PageLimit.make(5)

export const attemptQuestionRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/egzamin/podejscie/$attemptId/$questionNumber',
)

export const endAttemptErrorMessage = (
  error: FinishMockExamAttemptError | Error,
  fallback: string,
) =>
  Predicate.isTagged(error, 'MockExamAttemptNotInProgress')
    ? 'To podejście już się zakończyło.'
    : fallback

export const unavailableMessages = {
  [noExamBlueprint]: 'Egzamin nie jest jeszcze dostępny na Twojej ścieżce.',
  [tooFewExamQuestions]:
    'Egzamin jest chwilowo niedostępny: w jednej z części brakuje pytań do losowania.',
} satisfies Record<MockExamUnavailableReason, string>

export const attemptSummaryRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/egzamin/podejscie/$attemptId/podsumowanie',
)

export const examVerdictLabel = (passed: boolean | null) => {
  if (passed === null) {
    return 'Wynik niepełny'
  }

  return passed ? 'Zdany' : 'Niezdany'
}

export const examVerdictBadgeVariant = (passed: boolean | null) => {
  if (passed === null) {
    return 'outline'
  }

  return passed ? 'outline-success' : 'outline-destructive'
}

export const isUnfinishedAttempt = (attempt: MockExamAttempt | null) =>
  attempt?.status === inProgressAttempt || attempt?.status === pausedAttempt

export const attemptProgressOf = (attempt: MockExamAttempt) => {
  const answered = QuestionCount.make(
    attempt.questions.filter(({ isAnswered }) => isAnswered).length,
  )

  return {
    answered,
    total: attempt.questionCount,
    percent: ratioToPercent(calculateCompletionRatio(answered, attempt.questionCount)),
  }
}

export const saveAnswerMutationKey = (attemptId: MockExamAttemptId) => [
  'saveAttemptAnswer',
  attemptId,
]

export const openQuestionsOf = (attempt: MockExamAttempt | null) => ({
  unanswered: attempt?.questions.filter(({ isAnswered }) => !isAnswered).length ?? 0,
  flagged: attempt?.questions.filter(({ isFlagged }) => isFlagged).length ?? 0,
})

export const scoredAttemptSummary = 'scored'
export const abandonedAttemptSummary = 'abandoned'
export const unfinishedAttemptSummary = 'unfinished'

export type AttemptSummary =
  | {
      readonly kind: typeof scoredAttemptSummary
      readonly attempt: MockExamAttempt
      readonly result: MockExamResult
    }
  | { readonly kind: typeof abandonedAttemptSummary }
  | { readonly kind: typeof unfinishedAttemptSummary }

export const attemptSummaryOf = (attempt: MockExamAttempt | null): AttemptSummary | null => {
  if (attempt === null) {
    return null
  }

  if (attempt.result !== null) {
    return { kind: scoredAttemptSummary, attempt, result: attempt.result }
  }

  return attempt.status === abandonedAttempt
    ? { kind: abandonedAttemptSummary }
    : { kind: unfinishedAttemptSummary }
}
