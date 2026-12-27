import { OralSessionAlreadyStarted } from '@inzpro/api-contracts/modules/oral-study/errors'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import type React from 'react'
import { PreviewStartButton } from '~platform/features/learningSession/components/PreviewStartButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartOralFavoritesSessionMutation } from '../hooks/useStartOralFavoritesSessionMutation'

type StartOralFavoritesSessionButtonProps = {
  categoryId: OralQuestionCategoryId | undefined
  questionCount: QuestionCount
}

export const StartOralFavoritesSessionButton: React.FC<StartOralFavoritesSessionButtonProps> = ({
  categoryId,
  questionCount,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartOralFavoritesSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { categoryId, questionCount },
      }),
      {
        loading: { title: 'Rozpoczynanie sesji ulubionych…' },
        success: { title: 'Sesja ulubionych została rozpoczęta.' },
        error: error => {
          if (Schema.is(OralSessionAlreadyStarted)(error)) {
            return {
              title: 'Masz już rozpoczętą sesję ulubionych w tym zakresie.',
              action: {
                label: 'Przejdź do sesji',
                onAction: () =>
                  void navigate({
                    to: '/ustny/sesja/$sessionId/$questionNumber',
                    params: {
                      sessionId: error.sessionId,
                      questionNumber: error.currentPosition,
                    },
                    replace: true,
                  }),
              },
            }
          }

          return {
            title: Predicate.isTagged(error, 'StaleSessionPreview')
              ? 'Twoje ulubione pytania zmieniły się. Sprawdź szczegóły i spróbuj ponownie.'
              : 'Nie udało się rozpocząć sesji ulubionych. Spróbuj ponownie.',
          }
        },
      },
    )

  return (
    <PreviewStartButton
      previewQueryKey={oralStudyKeys.oralFavorites(user.id)}
      disabled={mutation.isPending}
      onClick={startSession}
    >
      Zacznij sesję ulubionych
    </PreviewStartButton>
  )
}
