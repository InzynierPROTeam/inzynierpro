import type { SaveExamFeedbackError } from '@inzpro/api-client/modules/submissions'
import type {
  GoalHistoryResponse,
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import type {
  ExamFeedback,
  MySubmission,
  PathExamFeedbackResponse,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  type ExamAccessScope,
  type ExamPart,
  includesExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import {
  type AppReportCategory,
  bugAppReport,
  ideaAppReport,
  otherAppReport,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  type DeclaredExamResult,
  type ExamFeedbackStep,
  examFeedbackStepValues,
  failedExamResult,
  passedExamResult,
  pendingExamResult,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  explanationErrorReport,
  favouritesLocation,
  languageErrorReport,
  mockExamReviewLocation,
  oralSessionLocation,
  otherReport,
  outdatedLegalBasisReport,
  type QuestionReportKind,
  type QuestionReportLocation,
  quizLocation,
  readOnlyCardLocation,
  reviewLocation,
  unclearContentReport,
  writtenSessionLocation,
  wrongAnswerReport,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  meaningCertainWording,
  unsureWording,
  verbatimWording,
  type WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import {
  appReportSubmission,
  inReviewSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  receivedSubmission,
  rejectedSubmission,
  resolvedSubmission,
  type SubmissionResolution,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { goalHistoryInfiniteQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import type { BadgeVariant } from '@inzpro/ui/components/badge'
import type { InfiniteData } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { Array as Arr, Predicate } from 'effect'
import { apiHttpClient } from '~platform/lib/api-client'
import { type PolishPluralForm, polishPluralForm } from '~platform/utils/plural'

export const questionReportKindLabels = {
  [wrongAnswerReport]: 'Błędna odpowiedź',
  [unclearContentReport]: 'Niejasna treść',
  [outdatedLegalBasisReport]: 'Nieaktualna podstawa prawna',
  [explanationErrorReport]: 'Błąd w wyjaśnieniu lub opracowaniu',
  [languageErrorReport]: 'Literówka lub błąd językowy',
  [otherReport]: 'Inny problem',
} satisfies Record<QuestionReportKind, string>

export const questionReportLocationLabels = {
  [writtenSessionLocation]: 'Sesja nauki pisemnej',
  [oralSessionLocation]: 'Sesja nauki ustnej',
  [reviewLocation]: 'Powtórki',
  [favouritesLocation]: 'Ulubione pytania',
  [mockExamReviewLocation]: 'Przegląd egzaminu',
  [readOnlyCardLocation]: 'Karta pytania',
  [quizLocation]: 'Mini-quiz',
} satisfies Record<QuestionReportLocation, string>

export const reportedQuestionKindLabels = {
  [writtenQuestionRevision]: 'Pytanie pisemne',
  [oralQuestionRevision]: 'Pytanie ustne',
  [knowledgeCheckRevision]: 'Pytanie sprawdzające',
} satisfies Record<QuestionContentRevisionKind, string>

export const appReportCategoryLabels = {
  [bugAppReport]: 'Błąd w aplikacji',
  [ideaAppReport]: 'Pomysł',
  [otherAppReport]: 'Inne',
} satisfies Record<AppReportCategory, string>

export const submissionStatusLabels = {
  [receivedSubmission]: 'Przyjęte',
  [inReviewSubmission]: 'W weryfikacji',
  [resolvedSubmission]: 'Rozwiązane',
  [rejectedSubmission]: 'Odrzucone',
} satisfies Record<SubmissionStatus, string>

export const submissionTypeLabels = {
  [questionReportSubmission]: 'Zgłoszenie błędu pytania',
  [recalledQuestionSetSubmission]: 'Pytania z egzaminu',
  [appReportSubmission]: 'Zgłoszenie problemu lub pomysłu',
} satisfies Record<MySubmission['type'], string>

export const submissionResolutionTitles = {
  [resolvedSubmission]: 'Zgłoszenie rozwiązane',
  [rejectedSubmission]: 'Zgłoszenie odrzucone',
} satisfies Record<SubmissionResolution, string>

export const submissionStatusBadgeVariants = {
  [receivedSubmission]: 'outline',
  [inReviewSubmission]: 'outline-primary',
  [resolvedSubmission]: 'outline-success',
  [rejectedSubmission]: 'outline-destructive',
} satisfies Record<SubmissionStatus, BadgeVariant>

export const wordingCertaintyLabels = {
  [verbatimWording]: 'Pamiętam dosłownie',
  [meaningCertainWording]: 'Pamiętam sens',
  [unsureWording]: 'Nie jestem pewien',
} satisfies Record<WordingCertainty, string>

export const examPartLabels = {
  [writtenExamAccess]: 'Egzamin pisemny',
  [oralExamAccess]: 'Egzamin ustny',
} satisfies Record<ExamPart, string>

export const defaultRecalledExamPart = (
  accessScope: ExamAccessScope,
  requested?: ExamPart,
): ExamPart => {
  if (requested !== undefined && includesExamPart(accessScope, requested)) {
    return requested
  }

  return accessScope === oralExamAccess ? oralExamAccess : writtenExamAccess
}

export const recalledQuestionSetExamDate = (
  examPart: ExamPart,
  goal: Pick<UserExamGoal, 'writtenAt' | 'oralExamDate'>,
) => (examPart === writtenExamAccess ? goal.writtenAt : goal.oralExamDate)

export const recalledQuestionSetContextDefaults = (
  path: UserQualificationPath,
  examPart: ExamPart = defaultRecalledExamPart(path.accessScope),
) => ({
  qualificationPathId: path.id,
  examSessionId: path.goal.examSessionId,
  districtChamberId: path.districtChamber?.id ?? null,
  examPart,
  examDate: recalledQuestionSetExamDate(examPart, path.goal),
})

export const recalledExamSessionChoices = (goals: ReadonlyArray<UserExamGoal>) =>
  Arr.dedupeWith(goals, (goal, other) => goal.examSessionId === other.examSessionId)

export const recalledExamSessions = ({ pages }: InfiniteData<typeof GoalHistoryResponse.Type>) =>
  recalledExamSessionChoices(pages.flatMap(page => page.data))

export const recalledExamSessionsQueryOptions = (
  userId: UserId,
  qualificationPathId: UserQualificationPath['id'],
) => ({
  ...goalHistoryInfiniteQueryOptions(apiHttpClient, userId, {
    params: { qualificationPathId },
    query: { limit: PageLimit.make(maximumPageLimit) },
  }),
  select: recalledExamSessions,
})

export const recalledExamDate = (
  sessions: ReadonlyArray<UserExamGoal>,
  examPart: ExamPart,
  examSessionId: string,
) => {
  const goal = sessions.find(candidate => candidate.examSessionId === examSessionId)

  return goal === undefined ? null : recalledQuestionSetExamDate(examPart, goal)
}

export const declaredExamResultLabels = {
  [passedExamResult]: 'Zdany',
  [failedExamResult]: 'Niezdany',
  [pendingExamResult]: 'Jeszcze nie wiem',
} satisfies Record<DeclaredExamResult, string>

export const examFeedbackTitles = {
  [writtenExamAccess]: 'Jak poszedł Ci egzamin pisemny?',
  [oralExamAccess]: 'Jak poszedł Ci egzamin ustny?',
} satisfies Record<ExamPart, string>

export const replaceExamFeedbackPart =
  (saved: ExamFeedback) =>
  (current: PathExamFeedbackResponse | undefined): PathExamFeedbackResponse | undefined =>
    current && {
      parts: current.parts.map(part =>
        part.examPart === saved.examPart && part.examSession.id === saved.examSession.id
          ? saved
          : part,
      ),
    }

export const hasExamFeedbackAnswers = ({ answers }: ExamFeedback) =>
  answers.opinionQuoteConsent ||
  [
    answers.declaredResult,
    answers.difficulty,
    answers.usefulness,
    answers.npsScore,
    answers.opinion,
    answers.suggestions,
  ].some(answer => answer !== null)

export const examFeedbackErrorMessage = (error: SaveExamFeedbackError | Error, fallback: string) =>
  Predicate.isTagged(error, 'ExamFeedbackSessionNotCurrent')
    ? 'Ankieta dotyczy innej sesji niż Twój obecny cel. Odśwież stronę.'
    : fallback

export const examFeedbackRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/ankieta-po-egzaminie',
)

export const recalledQuestionSetRouteApi = getRouteApi('/(app)/_authenticated/pytania-z-egzaminu')

export const isExamFeedbackPrompted = (feedback: ExamFeedback) =>
  feedback.isAfterExam && !feedback.isDismissed && !feedback.isCompleted

export const firstPromptedExamFeedback = ({ parts }: PathExamFeedbackResponse) =>
  parts.find(isExamFeedbackPrompted)

export const examFeedbacksAfterExam = ({ parts }: PathExamFeedbackResponse) =>
  parts.filter(part => part.isAfterExam)

export const examFeedbackStepNumber = (step: ExamFeedbackStep) =>
  examFeedbackStepValues.indexOf(step) + 1

export const examFeedbackPartOf = (
  parts: ReadonlyArray<ExamFeedback>,
  requested: ExamPart | undefined,
) => (parts.length === 1 ? parts[0] : parts.find(part => part.examPart === requested))

export const defaultExamFeedbackPart = (parts: ReadonlyArray<ExamFeedback>) =>
  (parts.find(part => !part.isCompleted) ?? parts[0])?.examPart

const recalledQuestionNouns: Record<PolishPluralForm, string> = {
  one: 'pytanie',
  few: 'pytania',
  many: 'pytań',
}

export const recalledQuestionCount = (count: number) =>
  `${count} ${recalledQuestionNouns[polishPluralForm(count)]}`

export const formatSubmissionText = (text: string) =>
  text === redactedSubmissionText ? '[usunięto]' : text
