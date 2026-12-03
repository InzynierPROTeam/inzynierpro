import {
  withdrawnQuestion,
  type QuestionChange,
} from '@inzpro/domain/modules/material-updates/material-update'
import { Badge } from '@inzpro/ui/components/badge'
import type React from 'react'

import { questionChangeLabels } from '../utils'

type QuestionChangeBadgeProps = { change: QuestionChange }

export const QuestionChangeBadge: React.FC<QuestionChangeBadgeProps> = ({ change }) => (
  <Badge
    size="sm"
    variant={change === withdrawnQuestion ? 'outline-destructive' : 'outline-primary'}
  >
    {questionChangeLabels[change]}
  </Badge>
)
