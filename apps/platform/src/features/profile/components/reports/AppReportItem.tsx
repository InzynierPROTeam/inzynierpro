import type { AppReportSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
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
import { appReportCategoryLabels } from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionStatusBadge } from './SubmissionStatusBadge'

type AppReportItemProps = { report: AppReportSubmission }

export const AppReportItem: React.FC<AppReportItemProps> = ({ report }) => {
  const { pathname, search } = new URL(report.pageUrl)

  return (
    <Item
      render={<li />}
      variant="outline"
    >
      <ItemHeader>
        <ItemTitle>{appReportCategoryLabels[report.category]}</ItemTitle>
        <SubmissionStatusBadge status={report.status} />
      </ItemHeader>
      <ItemContent>
        <ItemDescription className="line-clamp-3">{report.text}</ItemDescription>
        <EditorReply reply={report.editorReply} />
      </ItemContent>
      <ItemFooter className="text-muted-foreground text-xs">
        <span className="truncate">
          Strona: {pathname}
          {search}
        </span>
        <time dateTime={report.createdAt}>{formatDate(report.createdAt)}</time>
      </ItemFooter>
    </Item>
  )
}
