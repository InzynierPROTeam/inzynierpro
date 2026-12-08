import type { SessionCountSettings } from '@inzpro/api-contracts/modules/learning/responses'
import type {
  ReviewPreview,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import {
  reviewPreviewQueryOptions,
  reviewSessionQueryOptions,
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
import { BookOpenCheck, CalendarCheck, Scale } from 'lucide-react'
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

import { noDueReviewsMessage, reviewPreviewRouteApi } from '../utils'
import { StartReviewSessionButton } from './StartReviewSessionButton'

export const ReviewPreviewSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/start' }} />
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Zacznij powtórkę</h1>
        </CardTitle>
        <CardDescription>
          Powtórka obejmuje pytania, których termin powtórki już minął, zaczynając od najbardziej
          zaległych. Możesz ją przerwać w dowolnym momencie i wrócić do niej później.
        </CardDescription>
      </CardHeader>
      <SuspenseQueryWrapper fallback={<ReviewPreviewSkeleton />}>
        <ReviewPreviewContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const ReviewPreviewContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = reviewPreviewRouteApi.useSearch()

  const req = {
    params: { qualificationPathId: selectedPath.id },
    query: { documentId: search['akt-prawny'] },
  }

  return (
    <SuspenseQuery
      options={reviewSessionQueryOptions(apiHttpClient, user.id, req)}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={reviewPreviewQueryOptions(apiHttpClient, user.id, req)}
          isDataEmpty={preview => preview === null}
          noDataFallback={<UnavailableReviews />}
        >
          {preview =>
            preview.settings === null ? (
              <NothingDue nextDueAt={preview.nextDueAt} />
            ) : (
              <ReviewPreviewDetails
                preview={preview}
                settings={preview.settings}
              />
            )
          }
        </SuspenseQuery>
      }
    >
      {session => <ActiveReview session={session} />}
    </SuspenseQuery>
  )
}

type ReviewPreviewDetailsProps = { preview: ReviewPreview; settings: SessionCountSettings }

const ReviewPreviewDetails: React.FC<ReviewPreviewDetailsProps> = ({ preview, settings }) => {
  const search = reviewPreviewRouteApi.useSearch()
  const navigate = reviewPreviewRouteApi.useNavigate()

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
        <StartReviewSessionButton
          documentId={preview.document?.id}
          questionCount={count}
        />
      </SessionPreviewFooter>
    </>
  )
}

const ReviewPreviewSkeleton = () => (
  <>
    <CardContent>
      <SessionDetails>
        <SessionPathDetail />
        <SessionDetailSkeleton />
        <SessionDetailSkeleton />
      </SessionDetails>
    </CardContent>
    <SessionPreviewFooter>
      <Button disabled>Zacznij powtórkę</Button>
    </SessionPreviewFooter>
  </>
)

type ActiveReviewProps = { session: StudySession }

const ActiveReview: React.FC<ActiveReviewProps> = ({ session }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BookOpenCheck />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Masz trwającą powtórkę</h2>
        </EmptyTitle>
        <EmptyDescription>{continueFromQuestionMessage(session.progress)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ContinueSessionButton
          session={session}
          replace
        >
          Przejdź do powtórki
        </ContinueSessionButton>
      </EmptyContent>
    </Empty>
  </CardContent>
)

type NothingDueProps = { nextDueAt: ReviewPreview['nextDueAt'] }

const NothingDue: React.FC<NothingDueProps> = ({ nextDueAt }) => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CalendarCheck />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>
          <h2>Brak pytań do powtórki</h2>
        </EmptyTitle>
        <EmptyDescription>{noDueReviewsMessage(nextDueAt)}</EmptyDescription>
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

const UnavailableReviews = () => (
  <CardContent>
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          <h2>Powtórka niedostępna</h2>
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
