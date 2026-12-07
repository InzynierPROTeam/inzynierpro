import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'

type DetailItemProps = {
  icon: React.ReactNode
  label?: string | null
  link?: React.ReactElement
  action?: React.ReactNode
  children: React.ReactNode
}

export const DetailItem: React.FC<DetailItemProps> = ({ icon, label, link, action, children }) => (
  <li>
    <Item
      variant="muted"
      size="sm"
      render={link}
    >
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          {icon}
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-0.5">
        {label && <ItemDescription className="line-clamp-none text-xs">{label}</ItemDescription>}
        <ItemTitle className="line-clamp-none wrap-anywhere whitespace-pre-line">
          {children}
        </ItemTitle>
      </ItemContent>
      {action && <ItemActions className="text-muted-foreground">{action}</ItemActions>}
    </Item>
  </li>
)

export const DetailItemSkeleton = () => (
  <li aria-hidden>
    <Item
      variant="muted"
      size="sm"
    >
      <ItemMedia>
        <Skeleton className="size-8 rounded-full" />
      </ItemMedia>
      <ItemContent className="gap-0.5">
        <TextSkeleton
          size="xs"
          className="w-20"
        />
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-48 max-w-full"
        />
      </ItemContent>
    </Item>
  </li>
)
