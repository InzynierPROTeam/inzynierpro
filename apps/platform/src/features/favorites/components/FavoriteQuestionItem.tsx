import type { FavoriteQuestionItem as FavoriteQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { toast } from '@inzpro/ui/components/toast'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useRemoveFavorite } from '../hooks/useRemoveFavorite'
import { QuestionFavoriteButton } from './QuestionFavoriteButton'

type FavoriteQuestionItemProps = { question: FavoriteQuestion }

export const FavoriteQuestionItem: React.FC<FavoriteQuestionItemProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const removeFavorite = useRemoveFavorite(user.id)

  const remove = () =>
    toast
      .promise(
        removeFavorite.mutateAsync({
          params: { qualificationPathId: selectedPath.id, questionId: question.questionId },
        }),
        {
          loading: { title: 'Usuwanie z ulubionych…' },
          success: { title: 'Usunięto pytanie z ulubionych.' },
          error: { title: 'Nie udało się usunąć pytania z ulubionych. Spróbuj ponownie.' },
        },
      )
      .catch(constVoid)

  return (
    <Item
      render={<li />}
      variant="outline"
    >
      <ItemContent>
        <ItemTitle
          className="line-clamp-3"
          render={
            <Link
              to="/nauka/pytanie/$questionId"
              params={{ questionId: question.questionId }}
              className="hover:underline"
            />
          }
        >
          {question.body}
        </ItemTitle>
        <ItemDescription>{question.document.title}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <QuestionFavoriteButton
          isFavorite
          disabled={removeFavorite.isPending}
          onToggle={remove}
        />
      </ItemActions>
    </Item>
  )
}
