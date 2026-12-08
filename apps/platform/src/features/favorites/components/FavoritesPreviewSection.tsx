import type { SessionCountSettings } from '@inzpro/api-contracts/modules/learning/responses'
import type {
  FavoritesPreview,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import {
  favoritesPreviewQueryOptions,
  favoritesSessionQueryOptions,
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
import { BookOpenCheck, Scale, Star } from 'lucide-react'
import type React from 'react'
import { BackLink } from '~platform/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { ContinueSessionButton } from '~platform/features/learningSession/components/ContinueSessionButton'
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
import { apiHttpClient } from '~platform/lib/api-client'

import { favoritesPreviewRouteApi, noFavoritesMessage } from '../utils'
import { StartFavoritesSessionButton } from './StartFavoritesSessionButton'

export const FavoritesPreviewSection = () => (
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
      <SuspenseQueryWrapper fallback={<FavoritesPreviewSkeleton />}>
        <FavoritesPreviewContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const FavoritesPreviewContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = favoritesPreviewRouteApi.useSearch()

  const req = {
    params: { qualificationPathId: selectedPath.id },
    query: { documentId: search['akt-prawny'] },
  }

  return (
    <SuspenseQuery
      options={favoritesSessionQueryOptions(apiHttpClient, user.id, req)}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={favoritesPreviewQueryOptions(apiHttpClient, user.id, req)}
          isDataEmpty={preview => preview === null}
          noDataFallback={<UnavailableFavorites />}
        >
          {preview =>
            preview.settings === null ? (
              <NoFavorites />
            ) : (
              <FavoritesPreviewDetails
                preview={preview}
                settings={preview.settings}
              />
            )
          }
        </SuspenseQuery>
      }
    >
      {session => <ActiveFavoritesSession session={session} />}
    </SuspenseQuery>
  )
}

type FavoritesPreviewDetailsProps = { preview: FavoritesPreview; settings: SessionCountSettings }

const FavoritesPreviewDetails: React.FC<FavoritesPreviewDetailsProps> = ({ preview, settings }) => {
  const search = favoritesPreviewRouteApi.useSearch()
  const navigate = favoritesPreviewRouteApi.useNavigate()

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
                {preview.document?.title ?? 'Wszystkie kategorie'}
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
        <StartFavoritesSessionButton
          documentId={preview.document?.id}
          questionCount={count}
        />
      </SessionPreviewFooter>
    </>
  )
}

const FavoritesPreviewSkeleton = () => (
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

type ActiveFavoritesSessionProps = { session: StudySession }

const ActiveFavoritesSession: React.FC<ActiveFavoritesSessionProps> = ({ session }) => (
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

const NoFavorites = () => (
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
        <EmptyDescription>{noFavoritesMessage}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to="/pisemny/start" />}
        >
          Ucz się dalej
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)

const UnavailableFavorites = () => (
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
          render={<Link to="/pisemny" />}
        >
          Wróć do kategorii
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
