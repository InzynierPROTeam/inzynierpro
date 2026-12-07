import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Badge } from '@inzpro/ui/components/badge'
import { ItemFooter, ItemHeader } from '@inzpro/ui/components/item'
import { formatDate } from '@inzpro/utils/date'
import type React from 'react'

import { SubmissionStatusBadge } from './SubmissionStatusBadge'

type SubmissionItemHeaderProps = { label: string; status: MySubmission['status'] }

export const SubmissionItemHeader: React.FC<SubmissionItemHeaderProps> = ({ label, status }) => (
  <ItemHeader className="flex-wrap justify-start gap-2">
    <Badge
      size="sm"
      variant="outline"
    >
      {label}
    </Badge>
    <SubmissionStatusBadge status={status} />
  </ItemHeader>
)

type SubmissionNoteProps = { label: string; children: React.ReactNode }

export const SubmissionNote: React.FC<SubmissionNoteProps> = ({ label, children }) => (
  <div className="flex flex-col gap-0.5 text-sm">
    <p className="text-muted-foreground text-xs">{label}</p>
    <p className="wrap-anywhere whitespace-pre-line">{children}</p>
  </div>
)

type SubmissionItemFooterProps = { createdAt: UtcIsoDateTime; children: React.ReactNode }

export const SubmissionItemFooter: React.FC<SubmissionItemFooterProps> = ({
  createdAt,
  children,
}) => (
  <ItemFooter>
    <p className="text-muted-foreground text-xs">
      <time dateTime={createdAt}>{formatDate(createdAt)}</time>, {children}
    </p>
  </ItemFooter>
)
