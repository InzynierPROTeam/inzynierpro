import type { SessionCountSettings } from '@inzpro/api-contracts/modules/learning/responses'
import type {
  OralReviewPreview,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import {
  oralReviewPreviewQueryOptions,
  oralReviewSessionQueryOptions,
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
import { BookOpenCheck, CalendarCheck, Scale } from 'lucide-react'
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
import { OralChamberFilter } from '~platform/features/oralChamber/components/OralChamberFilter'
import { useOralQuestionScope } from '~platform/features/oralChamber/hooks/useOralQuestionScope'
import { ContinueOralSessionButton } from '~platform/features/oralSession/components/ContinueOralSessionButton'
import { apiHttpClient } from '~platform/lib/api-client'

import { noDueReviewsMessage, oralReviewPreviewRouteApi } from '../utils'
import { StartOralReviewSessionButton } from './StartOralReviewSessionButton'

export const OralReviewPreviewSection = () => (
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
      <SuspenseQueryWrapper fallback={<OralReviewPreviewSkeleton />}>
        <OralReviewPreviewContent />
      </SuspenseQueryWrapper>
    </Card>
  </section>
)

const OralReviewPreviewContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = oralReviewPreviewRouteApi.useSearch()
  const questionScope = useOralQuestionScope()

  const req = {
    params: { qualificationPathId: selectedPath.id },
    query: { categoryId: search['kategoria'] },
  }

  return (
    <SuspenseQuery
      options={oralReviewSessionQueryOptions(apiHttpClient, user.id, req)}
      isDataEmpty={session => session === null}
      noDataFallback={
        <SuspenseQuery
          options={oralReviewPreviewQueryOptions(apiHttpClient, user.id, {
            ...req,
            query: { ...req.query, questionScope },
          })}
          isDataEmpty={preview => preview === null}
          noDataFallback={<UnavailableReviews />}
        >
          {preview =>
            preview.settings === null ? (
              <NothingDue preview={preview} />
            ) : (
              <OralReviewPreviewDetails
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

type OralReviewPreviewDetailsProps = {
  preview: OralReviewPreview
  settings: SessionCountSettings
}

const OralReviewPreviewDetails: React.FC<OralReviewPreviewDetailsProps> = ({
  preview,
  settings,
}) => {
  const search = oralReviewPreviewRouteApi.useSearch()
  const navigate = oralReviewPreviewRouteApi.useNavigate()

  const count = getSessionQuestionCount(settings, search['liczba-pytan'])

  return (
    <>
      <CardContent className="flex flex-col gap-8">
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
        <OralChamberFilter reportedQuestionCount={preview.reportedInMyChamberQuestionCount} />
      </CardContent>
      <SessionPreviewFooter>
        <StartOralReviewSessionButton
          categoryId={preview.category?.id}
          questionCount={count}
          questionScope={preview.questionScope}
        />
      </SessionPreviewFooter>
    </>
  )
}

const OralReviewPreviewSkeleton = () => (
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
      <Button disabled>Zacznij powtórkę</Button>
    </SessionPreviewFooter>
  </>
)

type ActiveReviewProps = { session: OralStudySession }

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
        <ContinueOralSessionButton
          session={session}
          replace
        >
          Przejdź do powtórki
        </ContinueOralSessionButton>
      </EmptyContent>
    </Empty>
  </CardContent>
)

type NothingDueProps = { preview: OralReviewPreview }

const NothingDue: React.FC<NothingDueProps> = ({ preview }) => (
  <CardContent className="flex flex-col gap-8">
    <OralChamberFilter reportedQuestionCount={preview.reportedInMyChamberQuestionCount} />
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
        <EmptyDescription>{noDueReviewsMessage(preview.nextDueAt)}</EmptyDescription>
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
          render={<Link to="/ustny" />}
        >
          Wróć do kategorii
        </Button>
      </EmptyContent>
    </Empty>
  </CardContent>
)
