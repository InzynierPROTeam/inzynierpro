import type {
  ReviewPreview,
  StudySession,
} from '@inzpro/api-contracts/modules/written-study/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  activeStudySession,
  endedStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import {
  reviewPreviewQueryOptions,
  reviewSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import { Match } from 'effect'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { ContinueSessionButton } from '~platform/features/learningSession/components/ContinueSessionButton'
import {
  SessionTileContentError,
  SessionTileContentSkeleton,
} from '~platform/features/learningSession/components/LatestSessionContent'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { shortNoDueReviewsMessage } from '../utils'

type ReviewTileContentProps = {
  documentId?: ReferenceDocumentId
}

export const ReviewTileContent: React.FC<ReviewTileContentProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id }, query: { documentId } }

  return (
    <SuspenseQueryWrapper
      fallback={<SessionTileContentSkeleton actionLabel="Powtórz pytania" />}
      errorFallback={({ reset }) => <SessionTileContentError reset={reset} />}
    >
      <SuspenseQuery
        options={reviewSessionQueryOptions(apiHttpClient, user.id, req)}
        isDataEmpty={session => session === null}
        noDataFallback={<ReviewPreviewContent documentId={documentId} />}
      >
        {session =>
          Match.value(session).pipe(
            Match.when({ status: activeStudySession }, active => (
              <ActiveReviewContent session={active} />
            )),
            Match.when({ status: endedStudySession }, () => (
              <ReviewPreviewContent documentId={documentId} />
            )),
            Match.exhaustive,
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ActiveReviewContentProps = { session: StudySession }

const ActiveReviewContent: React.FC<ActiveReviewContentProps> = ({ session }) => (
  <>
    <CardContent className="my-auto flex flex-col gap-2">
      <CardDescription>Dokończ swoją powtórkę</CardDescription>
      <SessionProgress progress={session.progress} />
    </CardContent>
    <CardFooter className="*:flex-1">
      <ContinueSessionButton session={session}>Kontynuuj powtórkę</ContinueSessionButton>
    </CardFooter>
  </>
)

const ReviewPreviewContent: React.FC<ReviewTileContentProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={reviewPreviewQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { documentId },
      })}
      isDataEmpty={preview => preview === null}
      noDataFallback={<NoReviewsContent />}
    >
      {preview =>
        preview.dueQuestionCount > 0 ? (
          <DueReviewsContent preview={preview} />
        ) : (
          <NoDueReviewsContent preview={preview} />
        )
      }
    </SuspenseQuery>
  )
}

type ReviewPreviewProps = { preview: ReviewPreview }

const DueReviewsContent: React.FC<ReviewPreviewProps> = ({ preview }) => (
  <>
    <CardContent className="my-auto flex flex-col gap-2">
      <p>Do powtórki: {preview.dueQuestionCount}</p>
    </CardContent>
    <CardFooter className="*:flex-1">
      <Button
        variant="border-primary"
        render={
          <Link
            to="/pisemny/powtorka"
            search={{ 'akt-prawny': preview.document?.id }}
          />
        }
      >
        Powtórz pytania
      </Button>
    </CardFooter>
  </>
)

const NoDueReviewsContent: React.FC<ReviewPreviewProps> = ({ preview }) => {
  const now = useCurrentTime()

  return (
    <>
      <CardContent className="my-auto">
        <CardDescription>{shortNoDueReviewsMessage(preview.nextDueAt, now)}</CardDescription>
      </CardContent>
      <CardFooter className="*:flex-1">
        <Button
          variant="border-primary"
          disabled
        >
          Powtórz pytania
        </Button>
      </CardFooter>
    </>
  )
}

const NoReviewsContent = () => (
  <>
    <CardContent className="my-auto">
      <CardDescription>Powtórka niedostępna.</CardDescription>
    </CardContent>
    <CardFooter className="*:flex-1">
      <Button
        variant="border-primary"
        disabled
      >
        Powtórz pytania
      </Button>
    </CardFooter>
  </>
)
