import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { QuestionChange } from '@inzpro/domain/modules/material-updates/material-update'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { ChevronRight } from 'lucide-react'
import type React from 'react'

import { QuestionChangeBadge } from './QuestionChangeBadge'

type ChangedQuestionItemProps = {
  change: QuestionChange
  changedAt: UtcIsoDateTime
  source: string
  link: React.ReactElement | undefined
  children: React.ReactNode
}

export const ChangedQuestionItem: React.FC<ChangedQuestionItemProps> = ({
  change,
  changedAt,
  source,
  link,
  children,
}) => (
  <li>
    <Item
      variant="background-soft"
      render={link ?? <div />}
    >
      <ItemContent>
        <QuestionChangeBadge change={change} />
        <ItemTitle className="line-clamp-3">{children}</ItemTitle>
        <ItemDescription className="text-xs">
          <time dateTime={changedAt}>{formatDate(changedAt)}</time>, {source}
        </ItemDescription>
      </ItemContent>
      {link !== undefined && (
        <ItemActions>
          <ChevronRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover/item:translate-x-0.5"
          />
        </ItemActions>
      )}
    </Item>
  </li>
)

export const ChangedQuestionItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent>
        <Skeleton className="h-6.5 w-24 rounded-full" />
        <TextSkeleton
          size="sm"
          className="max-w-lg"
        />
        <TextSkeleton
          size="sm"
          className="w-40"
        />
      </ItemContent>
    </Item>
  </li>
)
