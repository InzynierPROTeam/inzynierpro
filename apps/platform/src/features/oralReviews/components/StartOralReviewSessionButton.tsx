import type { StartOralReviewSessionError } from '@inzpro/api-client/modules/oral-study'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useNavigate } from '@tanstack/react-router'
import type React from 'react'
import { PreviewStartButton } from '~platform/features/learningSession/components/PreviewStartButton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useStartOralReviewSessionMutation } from '../hooks/useStartOralReviewSessionMutation'
import { getOralReviewStartError } from '../utils'

type StartOralReviewSessionButtonProps = {
  categoryId: OralQuestionCategoryId | undefined
  questionCount: QuestionCount
  questionScope: OralQuestionScope
}

export const StartOralReviewSessionButton: React.FC<StartOralReviewSessionButtonProps> = ({
  categoryId,
  questionCount,
  questionScope,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartOralReviewSessionMutation(user.id)
  const navigate = useNavigate()

  const startSession = () =>
    toast.promise(
      mutation.mutateAsync({
        params: { qualificationPathId: selectedPath.id },
        payload: { categoryId, questionCount, questionScope },
      }),
      {
        loading: { title: 'Rozpoczynanie powtórki…' },
        success: { title: 'Powtórka została rozpoczęta.' },
        error: (error: StartOralReviewSessionError) => {
          const { title, continuation } = getOralReviewStartError(error)

          return {
            title,
            action:
              continuation === null
                ? undefined
                : {
                    label: 'Przejdź do powtórki',
                    onAction: () =>
                      void navigate({
                        to: '/ustny/sesja/$sessionId/$questionNumber',
                        params: continuation,
                        replace: true,
                      }),
                  },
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
      Zacznij powtórkę
    </PreviewStartButton>
  )
}
