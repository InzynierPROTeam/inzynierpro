import { StudySessionAlreadyStarted } from '@inzpro/api-contracts/modules/written-study/errors'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import type React from 'react'
import { PreviewStartButton } from '~platform/features/learningSession/components/PreviewStartButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartFavoritesSessionMutation } from '../hooks/useStartFavoritesSessionMutation'

type StartFavoritesSessionButtonProps = {
  documentId: ReferenceDocumentId | undefined
  questionCount: QuestionCount
}

export const StartFavoritesSessionButton: React.FC<StartFavoritesSessionButtonProps> = ({
  documentId,
  questionCount,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartFavoritesSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { documentId, questionCount },
      }),
      {
        loading: { title: 'Rozpoczynanie sesji ulubionych…' },
        success: { title: 'Sesja ulubionych została rozpoczęta.' },
        error: error => {
          if (Schema.is(StudySessionAlreadyStarted)(error)) {
            return {
              title: 'Masz już rozpoczętą sesję ulubionych w tym zakresie.',
              action: {
                label: 'Przejdź do sesji',
                onAction: () =>
                  void navigate({
                    to: '/pisemny/sesja/$sessionId/$questionNumber',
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
      previewQueryKey={writtenStudyKeys.favorites(user.id)}
      disabled={mutation.isPending}
      onClick={startSession}
    >
      Zacznij sesję ulubionych
    </PreviewStartButton>
  )
}
