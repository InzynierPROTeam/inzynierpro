import type {
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'

import type { QuestionReport, ReportedQuestionReport } from './question-report.model.js'
import type {
  RecalledQuestionSet,
  ReportedRecalledQuestionSet,
} from './recalled-question-set.model.js'

export type Submission =
  | { readonly type: typeof questionReportSubmission; readonly report: QuestionReport }
  | { readonly type: typeof recalledQuestionSetSubmission; readonly set: RecalledQuestionSet }

export type ReportedSubmission =
  | { readonly type: typeof questionReportSubmission; readonly reported: ReportedQuestionReport }
  | {
      readonly type: typeof recalledQuestionSetSubmission
      readonly reported: ReportedRecalledQuestionSet
    }
