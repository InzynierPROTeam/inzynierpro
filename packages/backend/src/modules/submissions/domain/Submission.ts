import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import type { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import type { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { ClientVersion, EditorReply } from '@inzpro/domain/modules/submissions/submission'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import type { RedactionField } from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

import type { AppReport } from './AppReport.js'
import type { QuestionReport, ReportedQuestionReport } from './QuestionReport.js'
import type { RecalledQuestionSet, ReportedRecalledQuestionSet } from './RecalledQuestionSet.js'

export const submissionKindsInLockOrder = [
  questionReportSubmission,
  recalledQuestionSetSubmission,
  appReportSubmission,
] as const

export type SubmissionReceipt = {
  readonly status: SubmissionStatus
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

export type AuthoredSubmission = SubmissionReference & {
  readonly pathId: Option.Option<QualificationPathId>
}

export type LockedSubmission = {
  readonly authorId: Option.Option<UserId>
  readonly status: SubmissionStatus
}

export type SubmissionRecord = Submission & {
  readonly clientVersion: Option.Option<ClientVersion>
  readonly locationId: Option.Option<Uuid>
}

export type SubmissionOutcome = {
  readonly submission: SubmissionReference
  readonly status: SubmissionStatus
  readonly editorReply: Option.Option<EditorReply>
}

export type SubmissionField = {
  readonly position: number
  readonly field: RedactionField
}

export type SubmissionRedaction = SubmissionField & {
  readonly id: Uuid
  readonly sourceId: Uuid
  readonly expiresAt: DateTime.Utc
}
