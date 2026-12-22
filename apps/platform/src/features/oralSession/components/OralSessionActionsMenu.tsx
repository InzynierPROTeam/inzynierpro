import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { oralSessionLocation } from '@inzpro/domain/modules/submissions/question-report'
import {
  oralSessionQueryOptions,
  oralSessionQuestionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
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
import { sessionReportLocation } from '~platform/features/learningSession/utils/session'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { QuestionReportDialogContent } from '~platform/features/submissions/components/QuestionReportDialog'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useEndOralSession } from '../hooks/useEndOralSession'
import { oralSessionQuestionRouteApi } from '../utils'

export const OralSessionActionsMenu = () => {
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
          <ReportOralQuestionMenuItem onClick={() => setIsReportOpen(true)} />
          <OralSessionMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={isReportOpen}
        onOpenChange={setIsReportOpen}
      >
        <OralQuestionReportDialogContent
          finalFocus={menuTrigger}
          onDone={() => setIsReportOpen(false)}
        />
      </Dialog>
    </>
  )
}

type ReportOralQuestionMenuItemProps = { onClick: () => void }

const ReportOralQuestionMenuItem: React.FC<ReportOralQuestionMenuItemProps> = ({ onClick }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId, questionNumber } = oralSessionQuestionRouteApi.useParams()

  const hasQuestion = useHydratedQueryData({
    ...oralSessionQuestionQueryOptions(apiHttpClient, user.id, {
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

type OralQuestionReportDialogContentProps = {
  finalFocus: React.RefObject<HTMLButtonElement | null>
  onDone: () => void
}

const OralQuestionReportDialogContent: React.FC<OralQuestionReportDialogContentProps> = ({
  finalFocus,
  onDone,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId, questionNumber } = oralSessionQuestionRouteApi.useParams()

  const question = useHydratedQueryData(
    oralSessionQuestionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId, position: questionNumber },
    }),
  )

  const session = useHydratedQueryData(
    oralSessionQueryOptions(apiHttpClient, user.id, {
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
      target={{ kind: oralQuestionRevision, revisionId: question.oralRevisionId }}
      location={sessionReportLocation(session.kind, oralSessionLocation)}
      locationId={question.sessionId}
    />
  )
}

const OralSessionMenuItem = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = oralSessionQuestionRouteApi.useParams()

  const session = useHydratedQueryData(
    oralSessionQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, sessionId },
    }),
  )

  if (session?.status === endedStudySession) {
    return (
      <DropdownMenuItem
        render={
          <Link
            to="/ustny/sesja/$sessionId/podsumowanie"
            params={{ sessionId }}
          />
        }
      >
        Zobacz podsumowanie
      </DropdownMenuItem>
    )
  }

  return <EndOralSessionMenuItem />
}

const EndOralSessionMenuItem = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { sessionId } = oralSessionQuestionRouteApi.useParams()
  const mutation = useEndOralSession(user.id)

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
