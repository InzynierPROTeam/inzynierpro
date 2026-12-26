import type {
  AppReportSubmission,
  QuestionReportSubmission,
  RecalledQuestionSetSubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Option } from 'effect'

import type { AppReport } from '../domain/AppReport.js'
import type { ReportedQuestionReport } from '../domain/QuestionReport.js'
import type { ReportedRecalledQuestionSet } from '../domain/RecalledQuestionSet.js'

export const toQuestionReportSubmissionResponse = ({
  report,
  questionText,
}: ReportedQuestionReport): QuestionReportSubmission => ({
  type: questionReportSubmission,
  id: report.id,
  qualificationPathId: report.qualificationPathId,
  kind: report.kind,
  question: { ...report.target, text: Option.getOrNull(questionText) },
  comment: Option.getOrNull(report.comment),
  location: report.location,
  status: report.status,
  editorReply: Option.getOrNull(report.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(report.createdAt),
})

export const toRecalledQuestionSetSubmissionResponse = ({
  set,
  examSession,
  districtChamber,
}: ReportedRecalledQuestionSet): RecalledQuestionSetSubmission => ({
  type: recalledQuestionSetSubmission,
  id: set.id,
  qualificationPathId: set.qualificationPathId,
  examSession: { id: examSession.id, name: examSession.name },
  districtChamber: Option.getOrNull(
    Option.map(districtChamber, chamber => ({ id: chamber.id, name: chamber.name })),
  ),
  examPart: set.context.examPart,
  examDate: Option.getOrNull(Option.map(set.context.examDate, dateTimeUtcToUtcIsoDateTime)),
  items: set.items.map(item => ({
    text: item.text,
    wordingCertainty: item.wordingCertainty,
    note: Option.getOrNull(item.note),
  })),
  status: set.status,
  editorReply: Option.getOrNull(set.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(set.createdAt),
})

export const toAppReportSubmissionResponse = (report: AppReport): AppReportSubmission => ({
  type: appReportSubmission,
  id: report.id,
  category: report.category,
  text: report.text,
  pageUrl: report.pageUrl,
  status: report.status,
  editorReply: Option.getOrNull(report.editorReply),
  createdAt: dateTimeUtcToUtcIsoDateTime(report.createdAt),
})
