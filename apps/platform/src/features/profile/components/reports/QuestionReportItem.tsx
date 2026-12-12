import type { QuestionReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import type React from 'react'
import {
  questionReportKindLabels,
  questionReportLocationLabels,
  reportedQuestionKindLabels,
  formatSubmissionText,
} from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionItemFooter, SubmissionItemHeader, SubmissionNote } from './SubmissionItemParts'

type QuestionReportItemProps = { report: QuestionReportSubmission }

export const QuestionReportItem: React.FC<QuestionReportItemProps> = ({ report }) => (
  <Item
    render={<li />}
    variant="background-soft"
  >
    <SubmissionItemHeader
      label={questionReportKindLabels[report.kind]}
      status={report.status}
    />
    <ItemContent className="gap-3">
      <div className="flex flex-col gap-0.5">
        <ItemDescription className="text-xs">
          {reportedQuestionKindLabels[report.question.kind]}
        </ItemDescription>
        {report.question.text !== null && (
          <ItemTitle className="line-clamp-2">{report.question.text}</ItemTitle>
        )}
      </div>
      {report.comment !== null && (
        <SubmissionNote label="Twój komentarz">
          {formatSubmissionText(report.comment)}
        </SubmissionNote>
      )}
      <EditorReply reply={report.editorReply} />
    </ItemContent>
    <SubmissionItemFooter createdAt={report.createdAt}>
      {questionReportLocationLabels[report.location]}
    </SubmissionItemFooter>
  </Item>
)
