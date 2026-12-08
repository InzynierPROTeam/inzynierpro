import type { GetSessionPreviewRes } from '@inzpro/api-client/modules/written-study'
import type { StudySession } from '@inzpro/api-contracts/modules/written-study/responses'
import {
  latestSessionQueryOptions,
  sessionPreviewQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Link } from '@tanstack/react-router'
import { BookOpenCheck, Scale } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import {
  activeSessionOf,
  continueFromQuestionMessage,
  sessionPreviewRouteApi,
} from '../utils/session'
import { getSessionQuestionCount } from '../utils/session-question-count'
import { ContinueSessionButton } from './ContinueSessionButton'
import {
  SessionCountDetail,
  SessionDetail,
  SessionDetailContent,
  SessionDetailIcon,
  SessionDetailLabel,
  SessionDetails,
  SessionDetailSkeleton,
  SessionDetailValue,
  SessionPathDetail,
} from './SessionDetails'
import { SessionPreviewFooter } from './SessionPreviewFooter'
import { StartSessionButton } from './StartSessionButton'

export const StartLearningSessionSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/pisemny' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Zacznij sesję nauki</h1>
        </CardTitle>
        <CardDescription>
          Poniżej znajdziesz szczegóły sesji nauki. Możesz ją przerwać w dowolnym momencie i wrócić
          do niej później.
        </CardDescription>
      </CardHeader>
      <SuspenseQueryWrapper fallback={<StudyPreviewSkeleton />}>
        <StudyPreview />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const StudyPreview = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = sessionPreviewRouteApi.useSearch()

  return (
    <SuspenseQuery
      options={{
        ...latestSessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { documentId: search['akt-prawny'] },
        }),
        select: activeSessionOf,
      }}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={sessionPreviewQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id },
            query: {
              documentId: search['akt-prawny'],
              fromDocumentId: search['obecny-akt-prawny'],
            },
          })}
          isDataEmpty={preview => preview === null}
          noDataFallback={<NoStudyPreview />}
        >
          {preview => <StudyPreviewDetails preview={preview} />}
        </SuspenseQuery>
      }
    >
      {session => <ActiveStudySession session={session} />}
    </SuspenseQuery>
  )
}

type ActiveStudySessionProps = { session: StudySession }

const ActiveStudySession: React.FC<ActiveStudySessionProps> = ({ session }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BookOpenCheck />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Masz trwającą sesję</h2>
        </EmptyTitle>
        <EmptyDescription>
          Sesja nauki jest w toku. {continueFromQuestionMessage(session.progress)}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ContinueSessionButton
          session={session}
          replace
        >
          Przejdź do sesji
        </ContinueSessionButton>
      </EmptyContent>
    </Empty>
  </CardContent>
)

type StudyPreviewDetailsProps = { preview: NonNullable<GetSessionPreviewRes> }

const StudyPreviewDetails: React.FC<StudyPreviewDetailsProps> = ({ preview }) => {
  const search = sessionPreviewRouteApi.useSearch()
  const navigate = sessionPreviewRouteApi.useNavigate()

  const count = getSessionQuestionCount(preview.settings, search['liczba-pytan'])

  return (
    <>
      <CardContent>
        <SessionDetails>
          <SessionPathDetail />
          <SessionDetail>
            <SessionDetailIcon>
              <Scale />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Kategoria</SessionDetailLabel>
              <SessionDetailValue>{preview.document.title}</SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
          <SessionCountDetail
            settings={preview.settings}
            count={count}
            onCountChange={questionCount =>
              navigate({
                search: previous => ({ ...previous, 'liczba-pytan': questionCount }),
                replace: true,
              })
            }
          />
        </SessionDetails>
      </CardContent>
      <SessionPreviewFooter>
        <StartSessionButton
          documentId={preview.document.id}
          questionCount={count}
          questionSelection={preview.questionSelection}
          disabled={preview.availableQuestionCount === 0}
        />
        {preview.availableQuestionCount === 0 && (
          <p className="text-muted-foreground text-xs">
            Pytania dla tej kategorii nie są jeszcze dostępne.
          </p>
        )}
      </SessionPreviewFooter>
    </>
  )
}

const StudyPreviewSkeleton = () => (
  <>
    <CardContent>
      <SessionDetails>
        <SessionPathDetail />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
      </SessionDetails>
    </CardContent>
    <SessionPreviewFooter>
      <Button disabled>Zacznij sesję</Button>
    </SessionPreviewFooter>
  </>
)

const NoStudyPreview = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Brak dostępnych pytań</h2>
        </EmptyTitle>
        <EmptyDescription>
          Wybrana kategoria jest niedostępna lub nie ma kolejnej kategorii do nauki.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to="/pisemny" />}
        >
          Wróć do kategorii
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
