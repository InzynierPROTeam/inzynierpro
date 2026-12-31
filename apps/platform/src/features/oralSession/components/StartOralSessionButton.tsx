import { OralSessionAlreadyStarted } from '@inzpro/api-contracts/modules/oral-study/errors'
import type {
  OralQuestionCategoryId,
  OralStudyGroup,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import type React from 'react'
import { PreviewStartButton } from '~platform/features/learningSession/components/PreviewStartButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartOralSessionMutation } from '../hooks/useStartOralSessionMutation'

type StartOralSessionButtonProps = {
  group?: OralStudyGroup
  categoryId: OralQuestionCategoryId
  questionCount: QuestionCount
  questionScope: OralQuestionScope
}

export const StartOralSessionButton: React.FC<StartOralSessionButtonProps> = ({
  categoryId,
  group,
  questionCount,
  questionScope,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartOralSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { categoryId, group, questionCount, questionScope },
      }),
      {
        loading: { title: 'Rozpoczynanie sesji…' },
        success: { title: 'Sesja nauki ustnej została rozpoczęta.' },
        error: error => {
          if (Schema.is(OralSessionAlreadyStarted)(error)) {
            return {
              title: 'Masz już rozpoczętą sesję z tej kategorii.',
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

          if (Predicate.isTagged(error, 'DistrictChamberNotChosen')) {
            return {
              title:
                'Ta ścieżka nie ma już wybranej izby okręgowej. Odśwież stronę i spróbuj ponownie.',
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
      previewQueryKey={oralStudyKeys.oralProgress(user.id, selectedPath.id)}
      disabled={mutation.isPending}
      onClick={startSession}
    >
      Zacznij sesję
    </PreviewStartButton>
  )
}
