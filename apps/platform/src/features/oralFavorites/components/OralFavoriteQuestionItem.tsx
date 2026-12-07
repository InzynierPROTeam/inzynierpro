import type { OralFavoriteQuestionItem as OralFavoriteQuestion } from '@inzpro/api-contracts/modules/oral-study/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type OralFavoriteQuestionItemProps = { question: OralFavoriteQuestion }

export const OralFavoriteQuestionItem: React.FC<OralFavoriteQuestionItemProps> = ({ question }) => (
  <li>
    <Item
      variant="background-soft"
      render={
        <Link
          to="/ustny/pytanie/$questionId"
          params={{ questionId: question.questionId }}
        />
      }
    >
      <ItemContent className="gap-1">
        <ItemTitle className="line-clamp-2 block">
          <RichText
            content={question.body.content}
            assets={question.body.assets}
          />
        </ItemTitle>
        <ItemDescription className="line-clamp-2 text-xs">{question.category.name}</ItemDescription>
      </ItemContent>
    </Item>
  </li>
)

export const OralFavoriteQuestionItemSkeleton = () => (
  <li aria-hidden>
    <Item variant="background-soft">
      <ItemContent className="gap-1">
        <TextSkeleton
          size="sm"
          leading="snug"
          lines={2}
          className="max-w-xl"
        />
        <TextSkeleton
          size="xs"
          className="max-w-48"
        />
      </ItemContent>
    </Item>
  </li>
)
