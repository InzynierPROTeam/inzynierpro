import type {
  AttemptQuestionState,
  MockExamAttempt,
} from '@inzpro/api-contracts/modules/mock-exams/responses'
import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button, buttonVariants } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Clock, Grid3x3 } from 'lucide-react'
import type React from 'react'
import { useState } from 'react'
import { cx } from 'tailwind-variants'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { attemptQuestionRouteApi } from '../utils'

export const AttemptQuestionMapDialog = () => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon-md"
          />
        }
      >
        <Grid3x3 />
        <span className="sr-only">Mapa pytań</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Mapa pytań</DialogTitle>
          <DialogDescription>Wybierz pytanie, do którego chcesz przejść.</DialogDescription>
        </DialogHeader>
        <AttemptQuestionMap onNavigate={() => setIsOpen(false)} />
        <AttemptQuestionMapLegend />
      </DialogContent>
    </Dialog>
  )
}

type AttemptQuestionMapProps = { onNavigate: () => void }

const AttemptQuestionMap: React.FC<AttemptQuestionMapProps> = ({ onNavigate }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()

  return (
    <nav aria-label="Pytania egzaminu">
      <ol className="flex flex-wrap gap-2">
        <SuspenseQueryWrapper fallback={<AttemptQuestionMapSkeleton />}>
          <SuspenseQuery
            options={mockExamAttemptQueryOptions(apiHttpClient, user.id, {
              params: { qualificationPathId: selectedPath.id, attemptId },
            })}
            isDataEmpty={attempt => attempt === null}
            noDataFallback={null}
          >
            {attempt => (
              <AttemptQuestionMapLinks
                attempt={attempt}
                onNavigate={onNavigate}
              />
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </ol>
    </nav>
  )
}

type AttemptQuestionMapLinksProps = AttemptQuestionMapProps & { attempt: MockExamAttempt }

const AttemptQuestionMapLinks: React.FC<AttemptQuestionMapLinksProps> = ({
  attempt,
  onNavigate,
}) => {
  const { questionNumber } = attemptQuestionRouteApi.useParams()

  return attempt.questions.map(state => (
    <li key={state.position}>
      <Link
        to="/pisemny/egzamin/podejscie/$attemptId/$questionNumber"
        params={{ attemptId: attempt.id, questionNumber: state.position }}
        resetScroll={false}
        replace
        aria-current={state.position === questionNumber ? 'step' : undefined}
        aria-label={questionLinkLabel(state)}
        onClick={onNavigate}
        className={buttonVariants({
          variant: 'outline',
          size: 'icon-md',
          className: cx(
            'relative tabular-nums',
            state.isAnswered && 'border-primary/50 bg-primary/10 text-primary hover:bg-primary/20',
            state.position === questionNumber && 'border-primary text-primary',
          ),
        })}
      >
        {state.position}
        {state.isFlagged && (
          <Clock className="text-primary bg-background absolute -top-1 -right-1 size-4 rounded-full" />
        )}
      </Link>
    </li>
  ))
}

const AttemptQuestionMapSkeleton = () =>
  Array.from({ length: 10 }, (_, index) => (
    <li key={index}>
      <Skeleton className="size-8 rounded-4xl" />
    </li>
  ))

const AttemptQuestionMapLegend = () => (
  <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-2 text-xs">
    <li className="flex items-center gap-1.5">
      <span className="border-primary/50 bg-primary/10 size-3 rounded-full border" />
      Z odpowiedzią
    </li>
    <li className="flex items-center gap-1.5">
      <span className="border-border size-3 rounded-full border" />
      Bez odpowiedzi
    </li>
    <li className="flex items-center gap-1.5">
      <Clock className="text-primary size-3" />
      Do powrotu
    </li>
  </ul>
)

const questionLinkLabel = (state: AttemptQuestionState) =>
  `Pytanie ${state.position}, ${state.isAnswered ? 'z odpowiedzią' : 'bez odpowiedzi'}${state.isFlagged ? ', do powrotu' : ''}`
