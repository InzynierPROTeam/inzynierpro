import { Schema } from 'effect'

export const receivedSubmission = 'received'
export const inReviewSubmission = 'in_review'
export const resolvedSubmission = 'resolved'
export const rejectedSubmission = 'rejected'

export const submissionStatusValues = [
  receivedSubmission,
  inReviewSubmission,
  resolvedSubmission,
  rejectedSubmission,
] as const

export const SubmissionStatus = Schema.Literals(submissionStatusValues)

export type SubmissionStatus = typeof SubmissionStatus.Type

export const submissionResolutionValues = [resolvedSubmission, rejectedSubmission] as const

export const SubmissionResolution = Schema.Literals(submissionResolutionValues)

export type SubmissionResolution = typeof SubmissionResolution.Type

export const questionReportSubmission = 'question_report'
export const recalledQuestionSetSubmission = 'recalled_question_set'
export const appReportSubmission = 'app_report'

export const editorReplyMaxLength = 4000

export const EditorReply = Schema.String.check(
  Schema.isMaxLength(editorReplyMaxLength),
  Schema.isPattern(/\S/),
).pipe(Schema.brand('EditorReply'))

export type EditorReply = typeof EditorReply.Type

export const clientVersionMaxLength = 64

export const ClientVersion = Schema.NonEmptyString.check(
  Schema.isMaxLength(clientVersionMaxLength),
).pipe(Schema.brand('ClientVersion'))

export type ClientVersion = typeof ClientVersion.Type

export const redactedSubmissionText = '[redacted]'
