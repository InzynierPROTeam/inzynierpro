import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { NotebookPen, Star } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'

type QuestionListItemProps = {
  children: React.ReactNode
  link?: React.ReactElement
  isFavorite: boolean
  hasNote: boolean
  badge?: React.ReactNode
  description?: React.ReactNode
  footer?: React.ReactNode
}

export const QuestionListItem: React.FC<QuestionListItemProps> = ({
  children,
  link,
  isFavorite,
  hasNote,
  badge,
  description,
  footer,
}) => (
  <li>
    <Item
      variant="background-soft"
      className="hover:bg-muted/70 has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-ring/50 relative has-[a:focus-visible]:ring-3"
    >
      <ItemContent className="gap-1">
        {badge}
        <ItemTitle
          className={cx(
            'line-clamp-2 block',
            link !== undefined && 'outline-none after:absolute after:inset-0',
          )}
          render={link ?? <div />}
        >
          {children}
        </ItemTitle>
        {description && (
          <ItemDescription className="line-clamp-2 text-xs">{description}</ItemDescription>
        )}
      </ItemContent>
      <ItemActions className="self-start">
        <span className={cx('flex', isFavorite ? 'text-primary' : 'text-muted-foreground')}>
          <Star
            aria-hidden
            className="size-4"
          />
          <span className="sr-only">{isFavorite ? 'W ulubionych' : 'Poza ulubionymi'}</span>
        </span>
        <span className={cx('flex', hasNote ? 'text-primary' : 'text-muted-foreground')}>
          <NotebookPen
            aria-hidden
            className="size-4"
          />
          <span className="sr-only">{hasNote ? 'Ma notatkę' : 'Bez notatki'}</span>
        </span>
      </ItemActions>
      {footer}
    </Item>
  </li>
)

type QuestionListItemSkeletonProps = {
  description?: React.ReactNode
  footer?: React.ReactNode
}

export const QuestionListItemSkeleton: React.FC<QuestionListItemSkeletonProps> = ({
  description,
  footer,
}) => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          lines={2}
          className="max-w-xl"
        />
        {description}
      </ItemContent>
      <ItemActions className="text-muted-foreground self-start">
        <Star className="size-4" />
        <NotebookPen className="size-4" />
      </ItemActions>
      {footer}
    </Item>
  </li>
)
