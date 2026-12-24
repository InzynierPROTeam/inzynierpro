import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import type { SourceOutcome, WorkSourceRef } from '~backend/modules/editorial-work/public.js'
import type { SubmissionOutcome, SubmissionReference } from '~backend/modules/submissions/public.js'

export const toSubmissionReference = ({ type, id }: WorkSourceRef): SubmissionReference => {
  switch (type) {
    case questionReportSubmission:
      return { type: questionReportSubmission, id: QuestionReportId.make(id) }
    case recalledQuestionSetSubmission:
      return { type: recalledQuestionSetSubmission, id: RecalledQuestionSetId.make(id) }
    case appReportSubmission:
      return { type: appReportSubmission, id: AppReportId.make(id) }
  }
}

export const toSubmissionOutcome = ({
  source,
  status,
  reply,
}: SourceOutcome): SubmissionOutcome => ({
  submission: toSubmissionReference(source),
  status,
  editorReply: reply,
})
