import type { QuestionChange } from '@inzpro/domain/modules/material-updates/material-update'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

import { QuestionChangeBadge } from './QuestionChangeBadge'

type ChangedQuestionItemProps = {
  change: QuestionChange
  source: string
  link: React.ReactElement | undefined
  children: React.ReactNode
}

export const ChangedQuestionItem: React.FC<ChangedQuestionItemProps> = ({
  change,
  source,
  link,
  children,
}) => (
  <Item
    variant="background-soft"
    render={link ?? <div />}
  >
    <ItemContent className="gap-2">
      <QuestionChangeBadge change={change} />
      <ItemTitle className="line-clamp-3">{children}</ItemTitle>
      <ItemDescription>{source}</ItemDescription>
    </ItemContent>
    {link !== undefined && (
      <ItemActions>
        <ChevronRight aria-hidden="true" />
      </ItemActions>
    )}
  </Item>
)
