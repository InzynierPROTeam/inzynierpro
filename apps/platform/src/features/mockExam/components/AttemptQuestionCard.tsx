import type { AttemptQuestion } from '@inzpro/api-contracts/modules/mock-exams/responses'
import { pausedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import {
  attemptQuestionQueryOptions,
  mockExamAttemptQueryOptions,
} from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardAction, CardContent, CardHeader } from '@inzpro/ui/components/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { FileQuestionMark } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionAnswerFormSkeleton } from '~platform/features/learningSession/components/SessionAnswerFormSkeleton'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { attemptQuestionRouteApi } from '../utils'
import { AttemptAnswerForm } from './AttemptAnswerForm'
import { AttemptFlagButton } from './AttemptFlagButton'
import { AttemptPausedContent } from './AttemptPausedContent'
import { AttemptQuestionMapDialog } from './AttemptQuestionMapDialog'

export const AttemptQuestionCard = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()

  return (
    <Card className="w-full max-w-3xl self-center">
      <SuspenseQueryWrapper fallback={<AttemptQuestionSkeleton />}>
        <SuspenseQuery
          options={mockExamAttemptQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id, attemptId },
          })}
          isDataEmpty={attempt => attempt === null}
          noDataFallback={<MissingAttemptQuestion />}
        >
          {attempt =>
            attempt.status === pausedAttempt ? <AttemptPausedContent /> : <AttemptQuestionQuery />
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </Card>
  )
}

const AttemptQuestionQuery = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId, questionNumber } = attemptQuestionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={attemptQuestionQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, attemptId, position: questionNumber },
      })}
      isDataEmpty={question => question === null}
      noDataFallback={<MissingAttemptQuestion />}
    >
      {question => <AttemptQuestionContent question={question} />}
    </SuspenseQuery>
  )
}

type AttemptQuestionContentProps = { question: AttemptQuestion }

const AttemptQuestionContent: React.FC<AttemptQuestionContentProps> = ({ question }) => (
  <>
    <CardHeader className="@max-md:gap-4 @max-md:has-data-[slot=card-action]:grid-cols-1">
      <h2 className="text-base leading-relaxed font-medium @max-md:row-start-2">{question.body}</h2>
      <CardAction className="flex gap-2 @max-md:col-start-1 @max-md:row-span-1">
        <AttemptFlagButton question={question} />
        <AttemptQuestionMapDialog />
      </CardAction>
    </CardHeader>
    <CardContent>
      <AttemptAnswerForm
        key={`${question.position}:${question.selectedAnswerId}`}
        question={question}
      />
    </CardContent>
  </>
)

const AttemptQuestionSkeleton = () => (
  <>
    <CardHeader>
      <TextSkeleton
        size="base"
        leading="relaxed"
        lines={2}
        className="max-w-xl"
      />
    </CardHeader>
    <CardContent>
      <SessionAnswerFormSkeleton />
    </CardContent>
  </>
)

const MissingAttemptQuestion = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <FileQuestionMark />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h1>Nie znaleziono pytania</h1>
        </EmptyTitle>
        <EmptyDescription>
          To podejście nie istnieje, należy do innej ścieżki lub nie ma pytania o tym numerze.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/pisemny/egzamin" />}>Wróć do egzaminu</Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
