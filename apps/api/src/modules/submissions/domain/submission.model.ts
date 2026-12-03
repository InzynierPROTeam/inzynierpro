import type {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'

import type { AppReport } from './app-report.model.js'
import type { QuestionReport, ReportedQuestionReport } from './question-report.model.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from './recalled-question-set.model.js'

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
