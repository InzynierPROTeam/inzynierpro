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
import { Option } from 'effect'
import type { QuestionContentRevision } from '~backend/modules/learning-content/domain/QuestionContentRevisionModel.js'

import type { NewQuestionReport } from './QuestionReportModel.js'

const examPartByTargetKind = {
  [writtenQuestionRevision]: writtenExamAccess,
  [oralQuestionRevision]: oralExamAccess,
  [knowledgeCheckRevision]: oralExamAccess,
} as const satisfies Record<QuestionContentRevisionKind, ExamPart>

export const examPartOfTarget = (target: QuestionContentRevision): ExamPart =>
  examPartByTargetKind[target.kind]

export const lacksRequiredComment = (report: NewQuestionReport) =>
  requiresQuestionReportComment(report.kind) && Option.isNone(report.comment)
