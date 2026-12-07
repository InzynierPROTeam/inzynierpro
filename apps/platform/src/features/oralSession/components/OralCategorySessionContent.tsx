import type {
  OralCategoryResponse,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { activeStudySession } from '@inzpro/domain/modules/learning/study-session'
import {
  latestOralSessionQueryOptions,
  oralCategoryQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ContinueOralSessionButton } from './ContinueOralSessionButton'

const availableQuestionCountOf = ({ category }: typeof OralCategoryResponse.Type) =>
  category.availableQuestionCount

type OralCategorySessionContentProps = { categoryId: OralQuestionCategoryId }

export const OralCategorySessionContent: React.FC<OralCategorySessionContentProps> = ({
  categoryId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<OralCategorySessionContentSkeleton />}>
      <SuspenseQuery
        options={latestOralSessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId },
        })}
        isDataEmpty={session => session === null}
        noDataFallback={<FirstOralCategorySessionContent categoryId={categoryId} />}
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
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...oralCategoryQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, categoryId },
        }),
        select: availableQuestionCountOf,
      }}
      isDataEmpty={availableQuestionCount => availableQuestionCount === 0}
      noDataFallback={<UnavailableOralCategorySessionContent />}
    >
      {() => <NewOralCategorySessionContent categoryId={categoryId} />}
    </SuspenseQuery>
  )
}

const NewOralCategorySessionContent: React.FC<OralCategorySessionContentProps> = ({
  categoryId,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h3 className="font-semibold">Rozpocznij pierwszą sesję</h3>
      <CardDescription className="text-current/80">
        Przejdź do szczegółów sesji, aby przygotować się do odpowiedzi z tej kategorii.
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartOralCategorySessionButton categoryId={categoryId}>
        Zacznij naukę
      </StartOralCategorySessionButton>
    </CardFooter>
  </>
)

const UnavailableOralCategorySessionContent = () => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h3 className="font-semibold">Rozpocznij pierwszą sesję</h3>
      <CardDescription className="text-current/80">
        Pytania dla tej kategorii nie są jeszcze dostępne.
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button
        variant="primary-foreground"
        disabled
      >
        Zacznij naukę
      </Button>
    </CardFooter>
  </>
)

type ActiveOralCategorySessionContentProps = { session: OralStudySession }

const ActiveOralCategorySessionContent: React.FC<ActiveOralCategorySessionContentProps> = ({
  session,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <CardDescription className="text-current/80">Dokończ swoją sesję</CardDescription>
      <SessionProgress
        progress={session.progress}
        variant="primary-foreground"
      />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <ContinueOralSessionButton
        session={session}
        variant="primary-foreground"
      >
        Kontynuuj
      </ContinueOralSessionButton>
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
        <CardDescription className="text-current/80">Sesja zakończona</CardDescription>
        <Button
          variant="link"
          size="empty"
          nativeButton={false}
          className="text-current"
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
      <SessionProgress
        progress={session.progress}
        variant="primary-foreground"
      />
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
  children: React.ReactNode
}

const StartOralCategorySessionButton: React.FC<StartOralCategorySessionButtonProps> = ({
  categoryId,
  children,
}) => (
  <Button
    variant="primary-foreground"
    nativeButton={false}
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

const OralCategorySessionContentSkeleton = () => (
  <>
    <CardContent className="flex flex-col gap-2">
      <TextSkeleton
        size="sm"
        variant="primary-foreground"
        className="max-w-60"
      />
      <div className="flex flex-col gap-2">
        <div className="flex justify-between">
          <TextSkeleton
            size="sm"
            variant="primary-foreground"
            className="w-28"
          />
          <TextSkeleton
            size="sm"
            variant="primary-foreground"
            className="w-10"
          />
        </div>
        <Skeleton
          variant="primary-foreground"
          className="h-2 rounded-full"
        />
      </div>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button
        variant="primary-foreground"
        disabled
      >
        Kontynuuj
      </Button>
    </CardFooter>
  </>
)
