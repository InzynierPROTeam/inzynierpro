import type { FavoriteQuestionItem as FavoriteQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'

type FavoriteQuestionItemProps = { question: FavoriteQuestion }

export const FavoriteQuestionItem: React.FC<FavoriteQuestionItemProps> = ({ question }) => (
  <li>
    <Item
      variant="background-soft"
      render={
        <Link
          to="/nauka/pytanie/$questionId"
          params={{ questionId: question.questionId }}
        />
      }
    >
      <ItemContent className="gap-1">
        <ItemTitle className="line-clamp-2 block">{question.body}</ItemTitle>
        <ItemDescription className="line-clamp-2 text-xs">
          <QuestionDocumentLabel document={question.document} />
        </ItemDescription>
      </ItemContent>
    </Item>
  </li>
)

export const FavoriteQuestionItemSkeleton = () => (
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
          className="max-w-xs"
        />
      </ItemContent>
    </Item>
  </li>
)
