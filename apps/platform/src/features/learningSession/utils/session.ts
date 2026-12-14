import type {
  SessionQuestion,
  StudySession,
  StudySessionSummary,
} from '@inzpro/api-contracts/modules/written-study/responses'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  activeStudySession,
  endedStudySession,
  favoritesStudySession,
  hasOpenQuestions,
  regularStudySession,
  reviewStudySession,
  scoredQuestionCount,
  type SessionQuestionPosition,
  type StudySessionKind,
  type StudySessionStatus,
} from '@inzpro/domain/modules/learning/study-session'
import {
  favouritesLocation,
  oralSessionLocation,
  type QuestionReportLocation,
  reviewLocation,
  writtenSessionLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { getRouteApi } from '@tanstack/react-router'

export const summaryStep = 'summary'
export const endStep = 'end'
export const nextStep = 'next'
export const questionWithdrawn = 'question'
export const remainingWithdrawn = 'remaining'

export const sessionPreviewRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/start',
)

export const sessionQuestionRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/sesja/$sessionId/$questionNumber',
)

export const sessionSummaryRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/sesja/$sessionId/podsumowanie',
)

export const sessionNextStep = (
  position: SessionQuestionPosition,
  session: Pick<StudySession, 'status' | 'progress'>,
): typeof summaryStep | typeof endStep | typeof nextStep => {
  if (session.status === endedStudySession) {
    return summaryStep
  }

  return position >= session.progress.total || !hasOpenQuestions(session.progress)
    ? endStep
    : nextStep
}

export const sessionWithdrawalNotice = (
  question: Pick<SessionQuestion, 'position' | 'isWithdrawn' | 'answer'>,
  session: Pick<StudySession, 'status' | 'progress'> | null | undefined,
): typeof questionWithdrawn | typeof remainingWithdrawn | null => {
  const isSkipped = question.isWithdrawn && question.answer === null

  if (
    session !== null &&
    session !== undefined &&
    session.status !== endedStudySession &&
    !hasOpenQuestions(session.progress) &&
    session.progress.skipped > 0 &&
    (isSkipped || question.position < session.progress.total)
  ) {
    return remainingWithdrawn
  }

  return isSkipped ? questionWithdrawn : null
}

export const withdrawnQuestion = (question: SessionQuestion): SessionQuestion => ({
  ...question,
  isWithdrawn: true,
  answer: null,
})

type SessionScope = Pick<StudySessionSummary, 'kind' | 'document'>

const sessionScopeLabels = {
  [regularStudySession]: summary => summary.document?.title ?? '',
  [reviewStudySession]: summary => `Powtórka: ${summary.document?.title ?? 'wszystkie kategorie'}`,
  [favoritesStudySession]: summary =>
    summary.document === null ? 'Ulubione pytania' : `Ulubione: ${summary.document.title}`,
} satisfies Record<StudySessionKind, (summary: SessionScope) => string>

export const sessionScopeLabel = (summary: SessionScope): string =>
  sessionScopeLabels[summary.kind](summary)

const sessionResult = ({ result, progress, ...scope }: StudySessionSummary) => ({
  scopeLabel: sessionScopeLabel(scope),
  total: progress.total,
  scored: scoredQuestionCount(progress),
  answered: progress.answered,
  skipped: progress.skipped,
  correct: result.correct,
  unassisted: QuestionCount.make(progress.answered - result.assisted),
  percent: result.correctPercent,
})

export type SessionResult = ReturnType<typeof sessionResult>

export const sessionResultOf = (summary: StudySessionSummary | null): SessionResult | null =>
  summary === null ? null : sessionResult(summary)

const sessionReportLocations = {
  [reviewStudySession]: reviewLocation,
  [favoritesStudySession]: favouritesLocation,
} as const

export const sessionReportLocation = (
  kind: StudySessionKind,
  regularLocation: typeof writtenSessionLocation | typeof oralSessionLocation,
): QuestionReportLocation =>
  kind === regularStudySession ? regularLocation : sessionReportLocations[kind]

export const continueFromQuestionMessage = (progress: StudySession['progress']) =>
  `Wróć do niej, aby kontynuować od pytania ${progress.currentQuestion} z ${progress.total}.`

export const activeSessionOf = <Session extends { status: StudySessionStatus }>(
  session: Session | null,
) => (session?.status === activeStudySession ? session : null)
