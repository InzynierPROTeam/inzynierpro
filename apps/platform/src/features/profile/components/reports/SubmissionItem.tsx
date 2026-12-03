import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Match } from 'effect'
import type React from 'react'

import { AppReportItem } from './AppReportItem'
import { QuestionReportItem } from './QuestionReportItem'
import { RecalledQuestionSetItem } from './RecalledQuestionSetItem'

type SubmissionItemProps = { submission: MySubmission }

export const SubmissionItem: React.FC<SubmissionItemProps> = ({ submission }) =>
  Match.value(submission).pipe(
    Match.discriminatorsExhaustive('type')({
      [questionReportSubmission]: report => <QuestionReportItem report={report} />,
      [recalledQuestionSetSubmission]: recalledSet => (
        <RecalledQuestionSetItem recalledSet={recalledSet} />
      ),
      [appReportSubmission]: report => <AppReportItem report={report} />,
    }),
  )
