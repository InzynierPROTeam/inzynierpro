import type { OralFavoriteQuestionItem as OralFavoriteQuestion } from '@inzpro/api-contracts/modules/oral-study/responses'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { RichText } from '@inzpro/ui/components/rich-text'
import { toast } from '@inzpro/ui/components/toast'
import { Link } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import type React from 'react'
import { QuestionFavoriteButton } from '~platform/features/favorites/components/QuestionFavoriteButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useRemoveOralFavorite } from '../hooks/useRemoveOralFavorite'

type OralFavoriteQuestionItemProps = { question: OralFavoriteQuestion }

export const OralFavoriteQuestionItem: React.FC<OralFavoriteQuestionItemProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const removeFavorite = useRemoveOralFavorite(user.id)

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
              to="/ustny/pytanie/$questionId"
              params={{ questionId: question.questionId }}
              className="hover:underline"
            />
          }
        >
          <RichText
            content={question.body.content}
            assets={question.body.assets}
          />
        </ItemTitle>
        <ItemDescription>{question.category.name}</ItemDescription>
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
