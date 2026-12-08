import type { SessionCountSettings } from '@inzpro/api-contracts/modules/learning/responses'
import type {
  OralFavoritesPreview,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import {
  oralFavoritesPreviewQueryOptions,
  oralFavoritesSessionQueryOptions,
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
import { BookOpenCheck, Scale, Star } from 'lucide-react'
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
import { continueFromQuestionMessage } from '~platform/features/learningSession/utils/session'
import { getSessionQuestionCount } from '~platform/features/learningSession/utils/session-question-count'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  oralFavoritesPreviewRouteApi,
  noOralFavoritesMessage,
} from '~platform/features/oralFavorites/utils'
import { ContinueOralSessionButton } from '~platform/features/oralSession/components/ContinueOralSessionButton'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartOralFavoritesSessionButton } from './StartOralFavoritesSessionButton'

export const OralFavoritesPreviewSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/start' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Zacznij sesję ulubionych</h1>
        </CardTitle>
        <CardDescription>
          Sesja obejmuje pytania oznaczone przez Ciebie jako ulubione z wybranego zakresu, w
          kolejności katalogu. Możesz ją przerwać w dowolnym momencie i wrócić do niej później.
        </CardDescription>
      </CardHeader>
      <SuspenseQueryWrapper fallback={<OralFavoritesPreviewSkeleton />}>
        <OralFavoritesPreviewContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const OralFavoritesPreviewContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = oralFavoritesPreviewRouteApi.useSearch()

  const req = {
    params: { qualificationPathId: selectedPath.id },
    query: { categoryId: search.kategoria },
  }

  return (
    <SuspenseQuery
      options={oralFavoritesSessionQueryOptions(apiHttpClient, user.id, req)}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={oralFavoritesPreviewQueryOptions(apiHttpClient, user.id, req)}
          isDataEmpty={preview => preview === null}
          noDataFallback={<UnavailableOralFavorites />}
        >
          {preview =>
            preview.settings === null ? (
              <NoOralFavorites />
            ) : (
              <OralFavoritesPreviewDetails
                preview={preview}
                settings={preview.settings}
              />
            )
          }
        </SuspenseQuery>
      }
    >
      {session => <ActiveOralFavoritesSession session={session} />}
    </SuspenseQuery>
  )
}

type OralFavoritesPreviewDetailsProps = {
  preview: OralFavoritesPreview
  settings: SessionCountSettings
}

const OralFavoritesPreviewDetails: React.FC<OralFavoritesPreviewDetailsProps> = ({
  preview,
  settings,
}) => {
  const search = oralFavoritesPreviewRouteApi.useSearch()
  const navigate = oralFavoritesPreviewRouteApi.useNavigate()

  const count = getSessionQuestionCount(settings, search['liczba-pytan'])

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
              <SessionDetailValue>
                {preview.category?.name ?? 'Wszystkie kategorie'}
              </SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
          <SessionDetail>
            <SessionDetailIcon>
              <Star />
            </SessionDetailIcon>
            <SessionDetailContent>
              <SessionDetailLabel>Ulubione pytania</SessionDetailLabel>
              <SessionDetailValue>{preview.favoriteQuestionCount}</SessionDetailValue>
            </SessionDetailContent>
          </SessionDetail>
          <SessionCountDetail
            settings={settings}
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
        <StartOralFavoritesSessionButton
          categoryId={preview.category?.id}
          questionCount={count}
        />
      </SessionPreviewFooter>
    </>
  )
}

const OralFavoritesPreviewSkeleton = () => (
  <>
    <CardContent>
      <SessionDetails>
        <SessionPathDetail />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
      </SessionDetails>
    </CardContent>
    <SessionPreviewFooter>
      <Button disabled>Zacznij sesję ulubionych</Button>
    </SessionPreviewFooter>
  </>
)

type ActiveOralFavoritesSessionProps = { session: OralStudySession }

const ActiveOralFavoritesSession: React.FC<ActiveOralFavoritesSessionProps> = ({ session }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BookOpenCheck />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Masz trwającą sesję ulubionych</h2>
        </EmptyTitle>
        <EmptyDescription>{continueFromQuestionMessage(session.progress)}</EmptyDescription>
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

const NoOralFavorites = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <Star />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Brak ulubionych pytań</h2>
        </EmptyTitle>
        <EmptyDescription>{noOralFavoritesMessage}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to="/ustny/start" />}
        >
          Ucz się dalej
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)

const UnavailableOralFavorites = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Ulubione niedostępne</h2>
        </EmptyTitle>
        <EmptyDescription>Wybrana kategoria nie należy do Twojej ścieżki.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to="/ustny" />}
        >
          Wróć do kategorii
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
