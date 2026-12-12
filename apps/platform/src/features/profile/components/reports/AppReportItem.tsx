import type { AppReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { Item, ItemContent, ItemTitle } from '@inzpro/ui/components/item'
import type React from 'react'
import { appReportCategoryLabels, formatSubmissionText } from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionItemFooter, SubmissionItemHeader } from './SubmissionItemParts'

type AppReportItemProps = { report: AppReportSubmission }

export const AppReportItem: React.FC<AppReportItemProps> = ({ report }) => {
  const { pathname, search } = new URL(report.pageUrl)

  return (
    <Item
      render={<li />}
      variant="background-soft"
    >
      <SubmissionItemHeader
        label={appReportCategoryLabels[report.category]}
        status={report.status}
      />
      <ItemContent className="gap-3">
        <ItemTitle className="line-clamp-3">{formatSubmissionText(report.text)}</ItemTitle>
        <EditorReply reply={report.editorReply} />
      </ItemContent>
      <SubmissionItemFooter createdAt={report.createdAt}>
        <span className="wrap-anywhere">
          strona {pathname}
          {search}
        </span>
      </SubmissionItemFooter>
    </Item>
  )
}
