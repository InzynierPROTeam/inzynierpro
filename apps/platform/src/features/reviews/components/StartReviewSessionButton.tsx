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

import { useStartReviewSessionMutation } from '../hooks/useStartReviewSessionMutation'

type StartReviewSessionButtonProps = {
  documentId: ReferenceDocumentId | undefined
  questionCount: QuestionCount
}

export const StartReviewSessionButton: React.FC<StartReviewSessionButtonProps> = ({
  documentId,
  questionCount,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartReviewSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { documentId, questionCount },
      }),
      {
        loading: { title: 'Rozpoczynanie powtórki…' },
        success: { title: 'Powtórka została rozpoczęta.' },
        error: error => {
          if (Schema.is(StudySessionAlreadyStarted)(error)) {
            return {
              title: 'Masz już rozpoczętą powtórkę w tym zakresie.',
              action: {
                label: 'Przejdź do powtórki',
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
              ? 'Pytania do powtórki zmieniły się. Sprawdź szczegóły i spróbuj ponownie.'
              : 'Nie udało się rozpocząć powtórki. Spróbuj ponownie.',
          }
        },
      },
    )

  return (
    <PreviewStartButton
      previewQueryKey={writtenStudyKeys.progress(user.id, selectedPath.id)}
      disabled={mutation.isPending}
      onClick={startSession}
    >
      Zacznij powtórkę
    </PreviewStartButton>
  )
}
