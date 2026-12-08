import { Item, ItemContent, ItemHeader, ItemTitle } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import { useId } from 'react'

type QuestionSectionItemProps = {
  variant: React.ComponentProps<typeof Item>['variant']
  title: React.ReactNode
  children: React.ReactNode
}

export const QuestionSectionItem: React.FC<QuestionSectionItemProps> = ({
  variant,
  title,
  children,
}) => {
  const titleId = useId()

  return (
    <Item
      variant={variant}
      render={<section aria-labelledby={titleId} />}
    >
      <ItemHeader className="justify-start">
        <ItemTitle
          id={titleId}
          render={<h2 />}
        >
          {title}
        </ItemTitle>
      </ItemHeader>
      <ItemContent className="basis-full">{children}</ItemContent>
    </Item>
  )
}

type QuestionSectionItemSkeletonProps = Omit<QuestionSectionItemProps, 'children'>

export const QuestionSectionItemSkeleton: React.FC<QuestionSectionItemSkeletonProps> = ({
  variant,
  title,
}) => (
  <Item
    variant={variant}
    aria-hidden
  >
    <ItemHeader className="justify-start">
      <ItemTitle>{title}</ItemTitle>
    </ItemHeader>
    <ItemContent className="basis-full">
      <TextSkeleton
        size="sm"
        lines={2}
        className="max-w-xl"
      />
    </ItemContent>
  </Item>
)
