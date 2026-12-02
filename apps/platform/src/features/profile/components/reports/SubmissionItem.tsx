import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { questionReportSubmission } from '@inzpro/domain/modules/submissions/submission'
import type React from 'react'

import { QuestionReportItem } from './QuestionReportItem'
import { RecalledQuestionSetItem } from './RecalledQuestionSetItem'

type SubmissionItemProps = { submission: MySubmission }

export const SubmissionItem: React.FC<SubmissionItemProps> = ({ submission }) =>
  submission.type === questionReportSubmission ? (
    <QuestionReportItem report={submission} />
  ) : (
    <RecalledQuestionSetItem recalledSet={submission} />
  )
