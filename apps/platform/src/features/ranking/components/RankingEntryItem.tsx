import type { RankingEntry } from '@inzpro/api-contracts/modules/rankings/responses'
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { ChevronRight, EyeOff } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { UserAvatar } from '~platform/components/UserAvatar'
import { BricksAmount } from '~platform/features/learningXp/components/BricksAmount'

type RankingEntryItemProps = { entry: RankingEntry; own: boolean }

export const RankingEntryItem: React.FC<RankingEntryItemProps> = ({ entry, own }) => (
  <li aria-current={own ? 'true' : undefined}>
    <Item
      size="sm"
      variant="background-soft"
      className={cx(own && 'bg-primary/10')}
      render={
        entry.profileVisible ? (
          <Link
            to="/uzytkownik/$userId"
            params={{ userId: entry.userId }}
          />
        ) : undefined
      }
    >
      <ItemMedia className="text-muted-foreground w-8 justify-end text-sm font-medium tabular-nums">
        {entry.position}.
      </ItemMedia>
      <ItemMedia>
        <UserAvatar user={{ id: entry.userId, name: entry.name, image: entry.image }} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle className="block truncate">
          {entry.name}
          {own && <span className="text-muted-foreground font-normal"> (Ty)</span>}
        </ItemTitle>
      </ItemContent>
      <ItemActions className="gap-3 text-sm font-semibold">
        <BricksAmount amount={entry.xp} />
        {entry.profileVisible ? (
          <ChevronRight
            aria-hidden="true"
            className="text-muted-foreground size-4 transition-transform group-hover/item:translate-x-0.5"
          />
        ) : (
          <EyeOff
            role="img"
            aria-label="Profil prywatny"
            className="text-muted-foreground size-4"
          />
        )}
      </ItemActions>
    </Item>
  </li>
)

export const RankingEntryItemSkeleton = () => (
  <li aria-hidden>
    <Item
      size="sm"
      variant="background-soft"
    >
      <ItemMedia className="w-8 justify-end">
        <TextSkeleton
          size="sm"
          className="w-5"
        />
      </ItemMedia>
      <ItemMedia>
        <Skeleton className="size-8 rounded-full" />
      </ItemMedia>
      <ItemContent>
        <TextSkeleton
          size="sm"
          leading="snug"
          className="w-40"
        />
      </ItemContent>
      <ItemActions className="gap-3">
        <TextSkeleton
          size="sm"
          className="w-12"
        />
        <ChevronRight className="text-muted-foreground size-4 animate-pulse" />
      </ItemActions>
    </Item>
  </li>
)
