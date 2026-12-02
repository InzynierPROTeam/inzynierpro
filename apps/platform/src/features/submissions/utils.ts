import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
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
  inReviewSubmission,
  receivedSubmission,
  rejectedSubmission,
  resolvedSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import type { BadgeVariant } from '@inzpro/ui/components/badge'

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
  [mockExamReviewLocation]: 'Przegląd egzaminu próbnego',
  [readOnlyCardLocation]: 'Karta pytania',
  [quizLocation]: 'Mini-quiz',
} satisfies Record<QuestionReportLocation, string>

export const reportedQuestionKindLabels = {
  [writtenQuestionRevision]: 'Pytanie pisemne',
  [oralQuestionRevision]: 'Pytanie ustne',
  [knowledgeCheckRevision]: 'Pytanie sprawdzające',
} satisfies Record<QuestionContentRevisionKind, string>

export const submissionStatusLabels = {
  [receivedSubmission]: 'Przyjęte',
  [inReviewSubmission]: 'W weryfikacji',
  [resolvedSubmission]: 'Rozwiązane',
  [rejectedSubmission]: 'Odrzucone',
} satisfies Record<SubmissionStatus, string>

export const submissionStatusBadgeVariants = {
  [receivedSubmission]: 'outline',
  [inReviewSubmission]: 'outline-primary',
  [resolvedSubmission]: 'outline-success',
  [rejectedSubmission]: 'outline-destructive',
} satisfies Record<SubmissionStatus, BadgeVariant>
