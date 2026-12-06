import type { FavoriteQuestionItem as FavoriteQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'

type FavoriteQuestionItemProps = { question: FavoriteQuestion }

export const FavoriteQuestionItem: React.FC<FavoriteQuestionItemProps> = ({ question }) => (
  <li>
    <Item
      variant="muted-soft"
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
