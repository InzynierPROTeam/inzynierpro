import type { SessionQuestion } from '@inzpro/api-contracts/modules/written-study/responses'
import {
  endedStudySession,
  explanationAssistanceKind,
} from '@inzpro/domain/modules/learning/study-session'
import { sessionQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Lightbulb } from 'lucide-react'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { QuestionReferences } from '~platform/features/sources/components/QuestionReferences'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useRecordSessionAssistance } from '../hooks/useRecordSessionAssistance'

type SessionHintDialogProps = { question: SessionQuestion }

export const SessionHintDialog: React.FC<SessionHintDialogProps> = ({ question }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const assistance = useRecordSessionAssistance(user.id, {
    params: {
      qualificationPathId: selectedPath.id,
      sessionId: question.sessionId,
      position: question.position,
    },
    payload: { kind: explanationAssistanceKind },
  })

  const session = useHydratedQueryData(
    sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId: question.sessionId },
    }),
  )

  const needsAssistanceRecord =
    question.answer === null &&
    question.explanationOpenedAt === null &&
    !question.isWithdrawn &&
    session?.status !== endedStudySession

  const recordAssistanceOnOpen = (open: boolean) => {
    if (open && needsAssistanceRecord) {
      assistance.mutate()
    }
  }

  return (
    <Dialog onOpenChange={recordAssistanceOnOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon-md"
          />
        }
      >
        <Lightbulb />
        <span className="sr-only">Podpowiedź</span>
      </DialogTrigger>
      <DialogContent initialFocus="content">
        <DialogHeader>
          <DialogTitle>Podpowiedź</DialogTitle>
          <DialogDescription render={<div />}>
            <RichText
              content={question.explanation.content}
              assets={question.explanation.assets}
            />
          </DialogDescription>
        </DialogHeader>
        <QuestionReferences references={question.references} />
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
