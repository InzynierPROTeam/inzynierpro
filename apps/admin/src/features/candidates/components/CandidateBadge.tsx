import type { CandidateStatus } from '@inzpro/domain/modules/candidates/candidate'
import { Badge } from '@inzpro/ui/components/badge'
import { m } from '~admin/paraglide/messages.js'

const variants = {
  new: 'outline-primary',
  claimed: 'secondary',
  converted: 'outline-success',
  duplicate: 'outline',
  rejected: 'outline-destructive',
  needs_review: 'accent',
} as const

type CandidateBadgeProps = { status: CandidateStatus }

export const CandidateBadge = ({ status }: CandidateBadgeProps) => (
  <Badge variant={variants[status]}>{m[`candidates.${status}`]()}</Badge>
)
