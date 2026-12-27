import { StudySessionAlreadyStarted } from '@inzpro/api-contracts/modules/written-study/errors'
import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type { SessionQuestionSelection } from '@inzpro/domain/modules/learning/study-session'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartSessionMutation } from '../hooks/useStartSessionMutation'
import { PreviewStartButton } from './PreviewStartButton'

type StartSessionButtonProps = {
  documentId: ReferenceDocumentId
  questionCount: QuestionCount
  questionSelection: SessionQuestionSelection
  disabled: boolean
}

export const StartSessionButton: React.FC<StartSessionButtonProps> = ({
  documentId,
  questionCount,
  questionSelection,
  disabled,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { documentId, questionCount, questionSelection },
      }),
      {
        loading: { title: 'Rozpoczynanie sesji…' },
        success: { title: 'Sesja nauki została rozpoczęta.' },
        error: error => {
          if (Schema.is(StudySessionAlreadyStarted)(error)) {
            return {
              title: 'Masz już rozpoczętą sesję z tej kategorii.',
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
              ? 'Dostępne pytania zmieniły się. Sprawdź szczegóły sesji i spróbuj ponownie.'
              : 'Nie udało się rozpocząć sesji. Spróbuj ponownie.',
          }
        },
      },
    )

  return (
    <PreviewStartButton
      previewQueryKey={writtenStudyKeys.progress(user.id, selectedPath.id)}
      disabled={disabled || mutation.isPending}
      onClick={startSession}
    >
      Zacznij sesję
    </PreviewStartButton>
  )
}
