import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Item, ItemContent } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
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

export const SubmissionItemSkeleton = () => (
  <Item
    render={<li aria-hidden />}
    variant="background-soft"
  >
    <ItemContent className="gap-3">
      <div className="flex items-center justify-between gap-3">
        <TextSkeleton
          size="sm"
          className="w-32"
        />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <TextSkeleton
        size="sm"
        lines={2}
      />
      <TextSkeleton
        size="xs"
        className="w-24"
      />
    </ItemContent>
  </Item>
)
