import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  type QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  type ExamPart,
  oralExamAccess,
  writtenExamAccess,
} from '@inzpro/domain/modules/preparation/exam-access'
import { requiresQuestionReportComment } from '@inzpro/domain/modules/submissions/question-report'
import {
  type SubmissionStatus,
  SubmissionResolution,
} from '@inzpro/domain/modules/submissions/submission'
import { Option, Order, Schema } from 'effect'
import type { QuestionContentRevision } from '~backend/modules/learning-content/public.js'

import type { AppReport, NewAppReport } from './AppReport.js'
import type { NewQuestionReport } from './QuestionReport.js'
import {
  type NewRecalledQuestionSet,
  RecalledQuestion,
  type RecalledQuestionSet,
  RecalledQuestionSetContext,
} from './RecalledQuestionSet.js'
import { submissionKindsInLockOrder, type SubmissionReference } from './Submission.js'

export const inLockOrder = Order.combine(
  Order.mapInput(Order.Number, ({ type }: SubmissionReference) =>
    submissionKindsInLockOrder.indexOf(type),
  ),
  Order.mapInput(Order.String, ({ id }: SubmissionReference) => id),
)

const examPartByTargetKind = {
  [writtenQuestionRevision]: writtenExamAccess,
  [oralQuestionRevision]: oralExamAccess,
  [knowledgeCheckRevision]: oralExamAccess,
} as const satisfies Record<QuestionContentRevisionKind, ExamPart>

export const examPartOfTarget = (target: QuestionContentRevision): ExamPart =>
  examPartByTargetKind[target.kind]

export const lacksRequiredComment = (report: NewQuestionReport) =>
  requiresQuestionReportComment(report.kind) && Option.isNone(report.comment)

export const resolutionOfStatusChange = (
  previousStatus: SubmissionStatus,
  status: SubmissionStatus,
): Option.Option<SubmissionResolution> =>
  status !== previousStatus && Schema.is(SubmissionResolution)(status)
    ? Option.some(status)
    : Option.none()

export const isSameAppReport = (stored: AppReport, sent: NewAppReport) =>
  stored.category === sent.category && stored.text === sent.text

const sameContext = Schema.toEquivalence(RecalledQuestionSetContext)

const sameItems = Schema.toEquivalence(Schema.Array(RecalledQuestion))

export const isSameRecalledSet = (stored: RecalledQuestionSet, sent: NewRecalledQuestionSet) =>
  sameContext(stored.context, sent.context) && sameItems(stored.items, sent.items)
