import type {
  DocumentResponse,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { activeStudySession } from '@inzpro/domain/modules/learning/study-session'
import {
  documentQueryOptions,
  latestSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ContinueSessionButton } from './ContinueSessionButton'
import { SessionProgress } from './SessionProgress'
import { SessionSummaryLink } from './SessionSummaryLink'

const availableQuestionCountOf = ({ document }: typeof DocumentResponse.Type) =>
  document.availableQuestionCount

type DocumentSessionContentProps = { documentId: ReferenceDocumentId }

export const DocumentSessionContent: React.FC<DocumentSessionContentProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<DocumentSessionContentSkeleton />}>
      <SuspenseQuery
        options={latestSessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { documentId },
        })}
        isDataEmpty={session => session === null}
        noDataFallback={<FirstDocumentSessionContent documentId={documentId} />}
      >
        {session =>
          session.status === activeStudySession ? (
            <ActiveDocumentSessionContent session={session} />
          ) : (
            <EndedDocumentSessionContent
              session={session}
              documentId={documentId}
            />
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const FirstDocumentSessionContent: React.FC<DocumentSessionContentProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...documentQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id, documentId },
        }),
        select: availableQuestionCountOf,
      }}
      isDataEmpty={availableQuestionCount => availableQuestionCount === 0}
      noDataFallback={<UnavailableDocumentSessionContent />}
    >
      {() => <NewDocumentSessionContent documentId={documentId} />}
    </SuspenseQuery>
  )
}

const NewDocumentSessionContent: React.FC<DocumentSessionContentProps> = ({ documentId }) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <h3 className="font-semibold">Rozpocznij pierwszą sesję</h3>
      <CardDescription className="text-current/80">
        Przejdź do szczegółów sesji, aby przygotować się do nauki z tej kategorii.
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartDocumentSessionButton documentId={documentId}>Zacznij naukę</StartDocumentSessionButton>
    </CardFooter>
  </>
)

const UnavailableDocumentSessionContent = () => (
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

type ActiveDocumentSessionContentProps = { session: StudySession }

const ActiveDocumentSessionContent: React.FC<ActiveDocumentSessionContentProps> = ({ session }) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <CardDescription className="text-current/80">Dokończ swoją sesję</CardDescription>
      <SessionProgress
        progress={session.progress}
        variant="primary-foreground"
      />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <ContinueSessionButton
        session={session}
        variant="primary-foreground"
      >
        Kontynuuj
      </ContinueSessionButton>
    </CardFooter>
  </>
)

type EndedDocumentSessionContentProps = {
  session: StudySession
  documentId: ReferenceDocumentId
}

const EndedDocumentSessionContent: React.FC<EndedDocumentSessionContentProps> = ({
  session,
  documentId,
}) => (
  <>
    <CardContent className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardDescription className="text-current/80">Sesja zakończona</CardDescription>
        <SessionSummaryLink
          sessionId={session.id}
          className="text-current"
        />
      </div>
      <SessionProgress
        progress={session.progress}
        variant="primary-foreground"
      />
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <StartDocumentSessionButton documentId={documentId}>
        Zacznij nową sesję
      </StartDocumentSessionButton>
    </CardFooter>
  </>
)

type StartDocumentSessionButtonProps = {
  documentId: ReferenceDocumentId
  children: React.ReactNode
}

const StartDocumentSessionButton: React.FC<StartDocumentSessionButtonProps> = ({
  documentId,
  children,
}) => (
  <Button
    variant="primary-foreground"
    nativeButton={false}
    render={
      <Link
        to="/pisemny/start"
        search={{ 'akt-prawny': documentId }}
      />
    }
  >
    {children}
  </Button>
)

const DocumentSessionContentSkeleton = () => (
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
