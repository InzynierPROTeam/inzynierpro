import type { OralStudySession } from '@inzpro/api-contracts/modules/oral-study/responses'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { activeStudySession } from '@inzpro/domain/modules/learning/study-session'
import { latestOralSessionQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentSkeleton } from '~platform/features/learningSession/components/LatestSessionContent'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ContinueOralSessionButton } from './ContinueOralSessionButton'

type OralCategorySessionContentProps = {
  categoryId: OralQuestionCategoryId
  availableQuestionCount: QuestionCount
}

export const OralCategorySessionContent: React.FC<OralCategorySessionContentProps> = ({
  categoryId,
  availableQuestionCount,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<SessionTileContentSkeleton />}>
      <SuspenseQuery
        options={latestOralSessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId },
        })}
        isDataEmpty={session => session === null}
        noDataFallback={
          <FirstOralCategorySessionContent
            categoryId={categoryId}
            availableQuestionCount={availableQuestionCount}
          />
        }
      >
        {session =>
          session.status === activeStudySession ? (
            <ActiveOralCategorySessionContent session={session} />
          ) : (
            <EndedOralCategorySessionContent
              session={session}
              categoryId={categoryId}
            />
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const FirstOralCategorySessionContent: React.FC<OralCategorySessionContentProps> = ({
  categoryId,
  availableQuestionCount,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h3 className="font-semibold">Rozpocznij pierwszą sesję</h3>
      <CardDescription>
        {availableQuestionCount === 0
          ? 'Pytania dla tej kategorii nie są jeszcze dostępne.'
          : 'Przejdź do szczegółów sesji, aby przygotować się do odpowiedzi z tej kategorii.'}
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartOralCategorySessionButton
        categoryId={categoryId}
        disabled={availableQuestionCount === 0}
      >
        Zacznij naukę
      </StartOralCategorySessionButton>
    </CardFooter>
  </>
)

type ActiveOralCategorySessionContentProps = { session: OralStudySession }

const ActiveOralCategorySessionContent: React.FC<ActiveOralCategorySessionContentProps> = ({
  session,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <CardDescription>Dokończ swoją sesję</CardDescription>
      <SessionProgress progress={session.progress} />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <ContinueOralSessionButton session={session}>Kontynuuj</ContinueOralSessionButton>
    </CardFooter>
  </>
)

type EndedOralCategorySessionContentProps = {
  session: OralStudySession
  categoryId: OralQuestionCategoryId
}

const EndedOralCategorySessionContent: React.FC<EndedOralCategorySessionContentProps> = ({
  session,
  categoryId,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardDescription>Sesja zakończona</CardDescription>
        <Button
          variant="link"
          size="empty"
          nativeButton={false}
          render={
            <Link
              to="/ustny/sesja/$sessionId/podsumowanie"
              params={{ sessionId: session.id }}
            />
          }
        >
          Zobacz podsumowanie
        </Button>
      </div>
      <SessionProgress progress={session.progress} />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartOralCategorySessionButton categoryId={categoryId}>
        Zacznij nową sesję
      </StartOralCategorySessionButton>
    </CardFooter>
  </>
)

type StartOralCategorySessionButtonProps = {
  categoryId: OralQuestionCategoryId
  disabled?: boolean
  children: React.ReactNode
}

const StartOralCategorySessionButton: React.FC<StartOralCategorySessionButtonProps> = ({
  categoryId,
  disabled,
  children,
}) => (
  <Button
    nativeButton={false}
    disabled={disabled}
    render={
      <Link
        to="/ustny/start"
        search={{ kategoria: categoryId }}
      />
    }
  >
    {children}
  </Button>
)
