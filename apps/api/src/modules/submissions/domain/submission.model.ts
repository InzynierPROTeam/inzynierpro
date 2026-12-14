import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import type { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import type { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionStatus,
  receivedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import type { DateTime, Option } from 'effect'

import type { AppReport } from './app-report.model.js'
import type { QuestionReport, ReportedQuestionReport } from './question-report.model.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from './recalled-question-set.model.js'

export type SubmissionReceipt = {
  readonly status: typeof receivedSubmission
  readonly createdAt: DateTime.Utc
}

export type Submission =
  | { readonly type: typeof questionReportSubmission; readonly report: QuestionReport }
  | { readonly type: typeof recalledQuestionSetSubmission; readonly set: RecalledQuestionSet }
  | { readonly type: typeof appReportSubmission; readonly report: AppReport }

export type ReportedSubmission =
  | { readonly type: typeof questionReportSubmission; readonly reported: ReportedQuestionReport }
  | {
      readonly type: typeof recalledQuestionSetSubmission
      readonly reported: ReportedRecalledQuestionSet
    }
  | { readonly type: typeof appReportSubmission; readonly reported: AppReport }

export type SubmissionReference =
  | { readonly type: typeof questionReportSubmission; readonly id: QuestionReportId }
  | { readonly type: typeof recalledQuestionSetSubmission; readonly id: RecalledQuestionSetId }
  | { readonly type: typeof appReportSubmission; readonly id: AppReportId }

export type LockedSubmission = {
  readonly authorId: Option.Option<UserId>
  readonly status: SubmissionStatus
}
