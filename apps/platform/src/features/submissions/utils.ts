import type {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  type ExamAccessScope,
  type ExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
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
import {
  inReviewSubmission,
  receivedSubmission,
  rejectedSubmission,
  resolvedSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import type { BadgeVariant } from '@inzpro/ui/components/badge'
import { Array as Arr } from 'effect'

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

export const wordingCertaintyLabels = {
  [verbatimWording]: 'Pamiętam dosłownie',
  [meaningCertainWording]: 'Pamiętam sens',
  [unsureWording]: 'Nie jestem pewien',
} satisfies Record<WordingCertainty, string>

export const examPartLabels = {
  [writtenExamAccess]: 'Egzamin pisemny',
  [oralExamAccess]: 'Egzamin ustny',
} satisfies Record<ExamPart, string>

export const defaultRecalledExamPart = (accessScope: ExamAccessScope): ExamPart =>
  accessScope === oralExamAccess ? oralExamAccess : writtenExamAccess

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
