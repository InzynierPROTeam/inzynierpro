import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenSessionLocation } from '@inzpro/domain/modules/submissions/question-report'
import {
  sessionQueryOptions,
  sessionQuestionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { Dialog } from '@inzpro/ui/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@inzpro/ui/components/dropdown-menu'
import { Link } from '@tanstack/react-router'
import { Flag, LoaderCircle, MoreVertical } from 'lucide-react'
import type React from 'react'
import { useRef, useState } from 'react'
import {
  sessionQuestionRouteApi,
  sessionReportLocation,
} from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { QuestionReportDialogContent } from '~platform/features/submissions/components/QuestionReportDialog'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useEndSession } from '../hooks/useEndSession'

export const SessionActionsMenu = () => {
  const [isReportOpen, setIsReportOpen] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement>(null)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={menuTrigger}
              variant="outline"
              size="icon-md"
              aria-label="Opcje sesji"
            />
          }
        >
          <MoreVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <ReportQuestionMenuItem onClick={() => setIsReportOpen(true)} />
          <SessionMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={isReportOpen}
        onOpenChange={setIsReportOpen}
      >
        <SessionQuestionReportDialogContent
          finalFocus={menuTrigger}
          onDone={() => setIsReportOpen(false)}
        />
      </Dialog>
    </>
  )
}

type ReportQuestionMenuItemProps = { onClick: () => void }

const ReportQuestionMenuItem: React.FC<ReportQuestionMenuItemProps> = ({ onClick }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId, questionNumber } = sessionQuestionRouteApi.useParams()

  const hasQuestion = useHydratedQueryData({
    ...sessionQuestionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId, position: questionNumber },
    }),
    select: question => question !== null,
  })

  return (
    <DropdownMenuItem
      disabled={!hasQuestion}
      onClick={onClick}
    >
      <Flag />
      Zgłoś błąd
    </DropdownMenuItem>
  )
}

type SessionQuestionReportDialogContentProps = {
  finalFocus: React.RefObject<HTMLButtonElement | null>
  onDone: () => void
}

const SessionQuestionReportDialogContent: React.FC<SessionQuestionReportDialogContentProps> = ({
  finalFocus,
  onDone,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId, questionNumber } = sessionQuestionRouteApi.useParams()

  const question = useHydratedQueryData(
    sessionQuestionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId, position: questionNumber },
    }),
  )

  const session = useHydratedQueryData(
    sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId },
    }),
  )

  if (question === undefined || question === null || session === undefined || session === null) {
    return null
  }

  return (
    <QuestionReportDialogContent
      finalFocus={() => finalFocus.current}
      onDone={onDone}
      target={{ kind: writtenQuestionRevision, revisionId: question.questionRevisionId }}
      location={sessionReportLocation(session.kind, writtenSessionLocation)}
      locationId={question.sessionId}
    />
  )
}

const SessionMenuItem = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = sessionQuestionRouteApi.useParams()

  const isEnded = useHydratedQueryData({
    ...sessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId },
    }),
    select: session => session?.status === endedStudySession,
  })

  if (isEnded) {
    return (
      <DropdownMenuItem
        render={
          <Link
            to="/pisemny/sesja/$sessionId/podsumowanie"
            params={{ sessionId }}
          />
        }
      >
        Zobacz podsumowanie
      </DropdownMenuItem>
    )
  }

  return <EndSessionMenuItem />
}

const EndSessionMenuItem = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = sessionQuestionRouteApi.useParams()
  const mutation = useEndSession(user.id)

  const endSession = () =>
    mutation.mutate({ params: { qualificationPathId: selectedPath.id, sessionId } })

  return (
    <DropdownMenuItem
      disabled={mutation.isPending}
      onClick={endSession}
    >
      {mutation.isPending && <LoaderCircle className="animate-spin" />}
      Zakończ sesję
    </DropdownMenuItem>
  )
}
