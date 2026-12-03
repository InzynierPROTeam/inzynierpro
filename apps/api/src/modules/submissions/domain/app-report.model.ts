import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  AppReportCategory,
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  ClientVersion,
  EditorReply,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'

export const NewAppReport = Schema.Struct({
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  clientVersion: ClientVersion,
})

export type NewAppReport = typeof NewAppReport.Type

export const AppReport = Schema.Struct({
  id: AppReportId,
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  status: SubmissionStatus,
  editorReply: Schema.Option(EditorReply),
  createdAt: DateTimeUtc,
})

export type AppReport = typeof AppReport.Type
