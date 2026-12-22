import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import { Dialog } from '@inzpro/ui/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@inzpro/ui/components/dropdown-menu'
import { CircleCheck, LogOut, MoreVertical } from 'lucide-react'
import type React from 'react'
import { useRef, useState } from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { useFinishAttempt } from '../hooks/useFinishAttempt'
import { attemptQuestionRouteApi, isUnfinishedAttempt } from '../utils'
import { AbandonAttemptDialogContent } from './AbandonAttemptDialogContent'
import { FinishAttemptDialogContent } from './FinishAttemptDialogContent'

export const AttemptActionsMenu = () => {
  const { attemptId } = attemptQuestionRouteApi.useParams()
  const [isFinishOpen, setIsFinishOpen] = useState(false)
  const [isAbandonOpen, setIsAbandonOpen] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const finishAttempt = useFinishAttempt(attemptId)

  const requestFinish = () =>
    finishAttempt.needsConfirmation ? setIsFinishOpen(true) : void finishAttempt.finish()

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={menuTrigger}
              variant="outline"
              size="icon-md"
              aria-label="Opcje egzaminu"
            />
          }
        >
          <MoreVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <UnfinishedAttemptMenuItem
            disabled={finishAttempt.isPending}
            onClick={requestFinish}
          >
            <CircleCheck />
            Zakończ egzamin
          </UnfinishedAttemptMenuItem>
          <UnfinishedAttemptMenuItem
            variant="destructive"
            onClick={() => setIsAbandonOpen(true)}
          >
            <LogOut />
            Porzuć egzamin
          </UnfinishedAttemptMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog
        open={isFinishOpen}
        onOpenChange={setIsFinishOpen}
      >
        <FinishAttemptDialogContent
          finalFocus={() => menuTrigger.current}
          isPending={finishAttempt.isPending}
          onFinish={finishAttempt.finish}
        />
      </Dialog>
      <Dialog
        open={isAbandonOpen}
        onOpenChange={setIsAbandonOpen}
      >
        <AbandonAttemptDialogContent finalFocus={() => menuTrigger.current} />
      </Dialog>
    </>
  )
}

const UnfinishedAttemptMenuItem: React.FC<React.ComponentProps<typeof DropdownMenuItem>> = ({
  disabled,
  ...props
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()

  const isUnfinished = useHydratedQueryData({
    ...mockExamAttemptQueryOptions(apiHttpClient, user.id, {
      params: { qualificationPathId: selectedPath.id, attemptId },
    }),
    select: isUnfinishedAttempt,
  })

  return (
    <DropdownMenuItem
      disabled={disabled === true || !isUnfinished}
      {...props}
    />
  )
}
