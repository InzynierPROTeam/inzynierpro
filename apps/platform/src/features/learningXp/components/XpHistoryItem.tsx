import type { XpHistoryEntry } from '@inzpro/api-contracts/modules/learning-xp/responses'
import {
  badgeXpReason,
  completedRoundXpReason,
  examAnswerXpReason,
  finishedExamXpReason,
  oralSelfAssessmentXpReason,
  quizCheckXpReason,
  writtenAnswerXpReason,
  type XpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import {
  Award,
  BrickWall,
  ClipboardCheck,
  Flag,
  ListChecks,
  type LucideIcon,
  Mic2,
  PenLine,
} from 'lucide-react'
import type React from 'react'

import { xpHistoryEntryCount, xpHistoryEntryTitle } from '../utils/bricks'
import { BricksAmount } from './BricksAmount'

const reasonIcons = {
  [writtenAnswerXpReason]: PenLine,
  [oralSelfAssessmentXpReason]: Mic2,
  [quizCheckXpReason]: ListChecks,
  [examAnswerXpReason]: ClipboardCheck,
  [finishedExamXpReason]: ClipboardCheck,
  [completedRoundXpReason]: Flag,
  [badgeXpReason]: Award,
} satisfies Record<XpReason, LucideIcon>

type XpHistoryItemProps = { entry: XpHistoryEntry }

export const XpHistoryItem: React.FC<XpHistoryItemProps> = ({ entry }) => {
  const Icon = reasonIcons[entry.reason]
  const count = xpHistoryEntryCount(entry)

  return (
    <Item
      render={<li />}
      variant="outline"
    >
      <ItemMedia>
        <IconWrapper
          variant="muted"
          size="sm"
        >
          <Icon />
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <ItemTitle>{xpHistoryEntryTitle(entry)}</ItemTitle>
        <ItemDescription className="text-xs">
          <time dateTime={entry.lastAwardedAt}>{formatDate(entry.lastAwardedAt)}</time>
          {count !== null && <> · {count}</>}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="text-primary font-semibold">
        +<BricksAmount amount={entry.xp} />
      </ItemActions>
    </Item>
  )
}

export const XpHistoryItemSkeleton = () => (
  <Item
    render={<li aria-hidden />}
    variant="outline"
  >
    <ItemMedia>
      <IconWrapper
        variant="muted"
        size="sm"
      >
        <BrickWall className="animate-pulse" />
      </IconWrapper>
    </ItemMedia>
    <ItemContent className="gap-1">
      <TextSkeleton
        size="sm"
        className="w-40"
      />
      <TextSkeleton
        size="xs"
        className="w-24"
      />
    </ItemContent>
  </Item>
)
