import type { ReportQuestionPayload } from '@inzpro/api-contracts/modules/submissions/requests'
import type { QuestionReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { questionReportSubmission } from '@inzpro/domain/modules/submissions/submission'
import { Option } from 'effect'
import type {
  NewQuestionReport,
  ReportedQuestionReport,
} from '~api/modules/submissions/domain/question-report.model.js'

export const fromReportQuestionPayload = (payload: ReportQuestionPayload): NewQuestionReport => ({
  target: payload.target,
  kind: payload.kind,
  comment: Option.fromNullOr(payload.comment),
  location: payload.location,
  locationId: Option.fromNullOr(payload.locationId),
  clientVersion: payload.clientVersion,
})

export const toQuestionReportSubmissionDto = ({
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
