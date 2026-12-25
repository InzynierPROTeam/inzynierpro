import { OralSessionAlreadyStarted } from '@inzpro/api-contracts/modules/oral-study/errors'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useIsFetching } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Predicate, Schema } from 'effect'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartOralSession } from '../hooks/useStartOralSession'

type StartOralSessionButtonProps = {
  categoryId: OralQuestionCategoryId
  questionCount: QuestionCount
  questionScope: OralQuestionScope
}

export const StartOralSessionButton: React.FC<StartOralSessionButtonProps> = ({
  categoryId,
  questionCount,
  questionScope,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartOralSession(user.id)
  const navigate = useNavigate()

  const refreshingCount = useIsFetching({
    queryKey: oralStudyKeys.oralProgress(user.id, selectedPath.id),
  })

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { categoryId, questionCount, questionScope },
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
    <Button
      disabled={mutation.isPending || refreshingCount > 0}
      onClick={startSession}
    >
      Zacznij sesję
    </Button>
  )
}
