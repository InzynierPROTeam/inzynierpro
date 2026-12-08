import type {
  OralSessionPreview,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { reportedInMyChamberOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import {
  latestOralSessionQueryOptions,
  oralSessionPreviewQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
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
import { Mic2 } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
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
} from '~platform/features/learningSession/components/SessionDetails'
import { SessionPreviewFooter } from '~platform/features/learningSession/components/SessionPreviewFooter'
import {
  activeSessionOf,
  continueFromQuestionMessage,
} from '~platform/features/learningSession/utils/session'
import { getSessionQuestionCount } from '~platform/features/learningSession/utils/session-question-count'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { OralChamberFilter } from '~platform/features/oralChamber/components/OralChamberFilter'
import { useOralQuestionScope } from '~platform/features/oralChamber/hooks/useOralQuestionScope'
import { apiHttpClient } from '~platform/lib/api-client'

import { usePinOralPreviewCategory } from '../hooks/usePinOralPreviewCategory'
import { oralSessionPreviewRouteApi } from '../utils'
import { ContinueOralSessionButton } from './ContinueOralSessionButton'
import { StartOralSessionButton } from './StartOralSessionButton'

export const StartOralSessionSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/ustny' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Zacznij sesję nauki ustnej</h1>
        </CardTitle>
        <CardDescription>
          Odpowiedz na pytanie samodzielnie, odsłoń opracowanie i oceń, czy umiesz odpowiedzieć.
          Możesz przerwać sesję w dowolnym momencie i wrócić do niej później.
        </CardDescription>
      </CardHeader>
      <SuspenseQueryWrapper fallback={<OralStudyPreviewSkeleton />}>
        <OralStudyPreview />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const OralStudyPreview = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = oralSessionPreviewRouteApi.useSearch()
  const questionScope = useOralQuestionScope()

  return (
    <SuspenseQuery
      options={{
        ...latestOralSessionQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { categoryId: search.kategoria },
        }),
        select: activeSessionOf,
      }}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={oralSessionPreviewQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: selectedPath.id },
            query: {
              categoryId: search.kategoria,
              fromCategoryId: search['obecna-kategoria'],
              questionScope,
            },
          })}
          isDataEmpty={preview => preview === null}
          noDataFallback={
            questionScope === reportedInMyChamberOralQuestionScope ? (
              <NoReportedQuestions />
            ) : (
              <NoOralStudyPreview />
            )
          }
        >
          {preview => <OralStudyPreviewDetails preview={preview} />}
        </SuspenseQuery>
      }
    >
      {session => <ActiveOralSession session={session} />}
    </SuspenseQuery>
  )
}

type ActiveOralSessionProps = { session: OralStudySession }

const ActiveOralSession: React.FC<ActiveOralSessionProps> = ({ session }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Mic2 />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Masz trwającą sesję</h2>
        </EmptyTitle>
        <EmptyDescription>
          Sesja z kategorii „{session.category?.name ?? 'Wszystkie kategorie'}” jest w toku.{' '}
          {continueFromQuestionMessage(session.progress)}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ContinueOralSessionButton
          session={session}
          replace
        >
          Przejdź do sesji
        </ContinueOralSessionButton>
      </EmptyContent>
    </Empty>
  </CardContent>
)

type OralStudyPreviewDetailsProps = { preview: OralSessionPreview }

const OralStudyPreviewDetails: React.FC<OralStudyPreviewDetailsProps> = ({ preview }) => {
  const search = oralSessionPreviewRouteApi.useSearch()
  const navigate = oralSessionPreviewRouteApi.useNavigate()

  const pinCategory = usePinOralPreviewCategory(preview)

  const count = getSessionQuestionCount(preview.settings, search['liczba-pytan'])

  return (
    <>
      <CardContent className="flex flex-col gap-8">
        <SessionDetails>
          <SessionPathDetail />
          <SessionDetail>
            <SessionDetailIcon>
              <Mic2 />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Kategoria</SessionDetailLabel>
              <SessionDetailValue>{preview.category.name}</SessionDetailValue>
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
        <OralChamberFilter
          reportedQuestionCount={preview.reportedInMyChamberQuestionCount}
          beforeChange={pinCategory}
        />
      </CardContent>
      <SessionPreviewFooter>
        <StartOralSessionButton
          categoryId={preview.category.id}
          questionCount={count}
          questionScope={preview.questionScope}
        />
      </SessionPreviewFooter>
    </>
  )
}

const OralStudyPreviewSkeleton = () => (
  <>
    <CardContent className="flex flex-col gap-8">
      <SessionDetails>
        <SessionPathDetail />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
      </SessionDetails>
      <SessionDetailSkeleton />
    </CardContent>
    <SessionPreviewFooter>
      <Button disabled>Zacznij sesję</Button>
    </SessionPreviewFooter>
  </>
)

const NoReportedQuestions = () => (
  <CardContent className="flex flex-col gap-8">
    <OralChamberFilter reportedQuestionCount={QuestionCount.make(0)} />
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Brak pytań zgłoszonych w Twojej izbie</h2>
        </EmptyTitle>
        <EmptyDescription>
          Nie ma tu pytań zgłoszonych w Twojej izbie okręgowej. Wyłącz filtr, aby uczyć się ze
          wszystkich pytań ścieżki.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <BackToOralCategoriesButton />
      </EmptyContent>
    </Empty>
  </CardContent>
)

const NoOralStudyPreview = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Brak dostępnych pytań</h2>
        </EmptyTitle>
        <EmptyDescription>
          Wybrana kategoria jest niedostępna lub na Twojej ścieżce nie ma jeszcze pytań ustnych.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <BackToOralCategoriesButton />
      </EmptyContent>
    </Empty>
  </CardContent>
)

const BackToOralCategoriesButton = () => (
  <Button
    nativeButton={false}
    render={<Link to="/ustny" />}
  >
    Wróć do kategorii
  </Button>
)
