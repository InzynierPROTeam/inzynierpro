import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import { Button } from '@inzpro/ui/components/button'
import { Star } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useToggleFavoriteMutation } from '../hooks/useToggleFavoriteMutation'

type FavoriteToggleButtonProps = { question: SessionQuestion }

export const FavoriteToggleButton: React.FC<FavoriteToggleButtonProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useToggleFavoriteMutation(user.id, {
    params: {
      qualificationPathId: selectedPath.id,
      sessionId: question.sessionId,
      position: question.position,
    },
  })

  const toggleFavorite = () =>
    mutation.mutate({ questionId: question.questionId, isFavorite: !question.isFavorite })

  return (
    <Button
      variant="outline"
      size="icon-md"
      aria-pressed={question.isFavorite}
      disabled={mutation.isPending}
      onClick={toggleFavorite}
    >
      <Star className={cx(question.isFavorite && 'text-primary fill-current')} />
      <span className="sr-only">
        {question.isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
      </span>
    </Button>
  )
}
