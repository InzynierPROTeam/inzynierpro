import type {
  OralSessionQuestion,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { hasOpenQuestions } from '@inzpro/domain/modules/learning/study-session'
import {
  easySelfAssessment,
  hardSelfAssessment,
  mediumSelfAssessment,
  type OralSelfAssessment,
  oralSelfAssessmentValues,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Button, type ButtonVariantProps } from '@inzpro/ui/components/button'
import { Item, ItemContent } from '@inzpro/ui/components/item'
import { useNavigate } from '@tanstack/react-router'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'
import { useId } from 'react'
import { useLaunchBricks } from '~platform/features/learningXp/hooks/useLaunchBricks'
import { celebratedBadge } from '~platform/features/learningXp/utils/rewards'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { oralScaleExplainedStore } from '~platform/features/oralSession/stores'

import { useEndOralSessionMutation } from '../hooks/useEndOralSessionMutation'
import { useOralScaleExplained } from '../hooks/useOralScaleExplained'
import { useSubmitOralSelfAssessmentMutation } from '../hooks/useSubmitOralSelfAssessmentMutation'
import { selfAssessmentLevels } from '../utils'
import { ClosedOralQuestionAction } from './ClosedOralQuestionAction'
import { OralDifficultyScaleExplanation, OralDifficultyScaleHelp } from './OralDifficultyScale'

const selfAssessmentButtonVariants: Record<OralSelfAssessment, ButtonVariantProps['variant']> = {
  [hardSelfAssessment]: 'outline',
  [mediumSelfAssessment]: 'border-primary',
  [easySelfAssessment]: 'primary',
}

type OralSelfAssessmentActionsProps = { question: OralSessionQuestion }

export const OralSelfAssessmentActions: React.FC<OralSelfAssessmentActionsProps> = ({
  question,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const navigate = useNavigate()
  const submission = useSubmitOralSelfAssessmentMutation(user.id)
  const bricks = useLaunchBricks(user.id)
  const ending = useEndOralSessionMutation(user.id)

  const params = {
    qualificationPathId: selectedPath.id,
    sessionId: question.sessionId,
    position: question.position,
  }

  const moveOn = (session: OralStudySession) =>
    hasOpenQuestions(session.progress)
      ? void navigate({
          to: '/ustny/sesja/$sessionId/$questionNumber',
          params: { sessionId: session.id, questionNumber: session.progress.currentQuestion },
          resetScroll: false,
          replace: true,
        })
      : ending.mutate({
          params: { qualificationPathId: selectedPath.id, sessionId: session.id },
        })

  const assess = (selfAssessment: OralSelfAssessment, button: Element) => {
    oralScaleExplainedStore.markExplained()
    bricks.captureOrigin(button)
    submission.mutate(
      { params, payload: { oralRevisionId: question.oralRevisionId, selfAssessment } },
      {
        onSuccess: result => {
          bricks.launch(result)

          if (celebratedBadge(result.rewards) === undefined) {
            moveOn(result.session)
          }
        },
      },
    )
  }

  const stored = question.selfAssessment?.value
  const isPending = submission.isPending || ending.isPending
  const isScaleExplained = useOralScaleExplained()
  const headingId = useId()

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-center gap-2">
        <h3
          id={headingId}
          className="font-medium"
        >
          Oceń trudność pytania, aby przejść dalej
        </h3>
        <OralDifficultyScaleHelp />
      </div>
      <div
        role="group"
        aria-labelledby={headingId}
        className="mx-auto grid w-full max-w-md grid-cols-3 gap-2"
      >
        {oralSelfAssessmentValues.map(value => (
          <Button
            key={value}
            variant={selfAssessmentButtonVariants[value]}
            className="disabled:aria-pressed:opacity-100"
            aria-pressed={stored === value}
            disabled={stored !== undefined || question.isWithdrawn || isPending}
            onClick={event => assess(value, event.currentTarget)}
          >
            {submission.isPending && submission.variables.payload.selfAssessment === value && (
              <LoaderCircle className="animate-spin" />
            )}
            {selfAssessmentLevels[value].label}
          </Button>
        ))}
      </div>
      {!isScaleExplained && (
        <Item
          variant="outline"
          role="note"
          aria-label="Jak działa skala trudności"
        >
          <ItemContent>
            <OralDifficultyScaleExplanation />
          </ItemContent>
        </Item>
      )}
      {(stored !== undefined || question.isWithdrawn) && (
        <ClosedOralQuestionAction sessionId={question.sessionId} />
      )}
    </div>
  )
}
