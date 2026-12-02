import type { QuestionReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { formatDate } from '@inzpro/utils/date'
import type React from 'react'
import {
  questionReportKindLabels,
  questionReportLocationLabels,
  reportedQuestionKindLabels,
} from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionStatusBadge } from './SubmissionStatusBadge'

type QuestionReportItemProps = { report: QuestionReportSubmission }

export const QuestionReportItem: React.FC<QuestionReportItemProps> = ({ report }) => (
  <Item
    render={<li />}
    variant="outline"
  >
    <ItemHeader>
      <ItemTitle>{questionReportKindLabels[report.kind]}</ItemTitle>
      <SubmissionStatusBadge status={report.status} />
    </ItemHeader>
    <ItemContent>
      <ItemDescription className="line-clamp-2">
        {reportedQuestionKindLabels[report.question.kind]}
        {report.question.text !== null && `: ${report.question.text}`}
      </ItemDescription>
      {report.comment !== null && (
        <p className="text-sm">
          <span className="font-medium">Twój komentarz:</span> {report.comment}
        </p>
      )}
      <EditorReply reply={report.editorReply} />
    </ItemContent>
    <ItemFooter className="text-muted-foreground text-xs">
      <span>{questionReportLocationLabels[report.location]}</span>
      <time dateTime={report.createdAt}>{formatDate(report.createdAt)}</time>
    </ItemFooter>
  </Item>
)
