import type { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Badge } from '@inzpro/ui/components/badge'
import type React from 'react'

type MyChamberSourceBadgeProps = { sourceKinds: ReadonlyArray<RegionalSourceKind> }

export const MyChamberSourceBadge: React.FC<MyChamberSourceBadgeProps> = ({ sourceKinds }) =>
  sourceKinds.length > 0 && (
    <Badge
      variant="outline"
      size="xs"
    >
      Zgłoszone w Twojej izbie
    </Badge>
  )
