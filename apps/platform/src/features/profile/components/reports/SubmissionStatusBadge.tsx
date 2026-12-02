import type { MySubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { Badge } from '@inzpro/ui/components/badge'
import type React from 'react'
import {
  submissionStatusBadgeVariants,
  submissionStatusLabels,
} from '~platform/features/submissions/utils'

type SubmissionStatusBadgeProps = { status: MySubmission['status'] }

export const SubmissionStatusBadge: React.FC<SubmissionStatusBadgeProps> = ({ status }) => (
  <Badge
    size="sm"
    variant={submissionStatusBadgeVariants[status]}
  >
    {submissionStatusLabels[status]}
  </Badge>
)
