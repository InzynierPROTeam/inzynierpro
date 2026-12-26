import type {
  OralReviewPreview,
  OralStudySession,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralReviewPreviewQueryOptions,
  oralReviewSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import {
  SessionTileContentError,
  SessionTileContentSkeleton,
} from '~platform/features/learningSession/components/LatestSessionContent'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { ContinueOralSessionButton } from '~platform/features/oralSession/components/ContinueOralSessionButton'
import { apiHttpClient } from '~platform/lib/api-client'

import { shortNoDueReviewsMessage } from '../utils'

type OralReviewTileContentProps = {
  categoryId?: OralQuestionCategoryId
}

export const OralReviewTileContent: React.FC<OralReviewTileContentProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id }, query: { categoryId } }

  return (
    <SuspenseQueryWrapper
      fallback={<SessionTileContentSkeleton actionLabel="Powtórz pytania" />}
      errorFallback={({ reset }) => <SessionTileContentError reset={reset} />}
    >
      <SuspenseQuery
        options={oralReviewSessionQueryOptions(apiHttpClient, user.id, req)}
        isDataEmpty={session => session === null}
        noDataFallback={<OralReviewPreviewContent categoryId={categoryId} />}
      >
        {session => <ActiveOralReviewContent session={session} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ActiveOralReviewContentProps = { session: OralStudySession }

const ActiveOralReviewContent: React.FC<ActiveOralReviewContentProps> = ({ session }) => (
  <>
    <CardContent className="my-auto flex flex-col gap-2">
      <CardDescription>Dokończ swoją powtórkę</CardDescription>
      <SessionProgress progress={session.progress} />
    </CardContent>
    <CardFooter className="*:flex-1">
      <ContinueOralSessionButton session={session}>Kontynuuj powtórkę</ContinueOralSessionButton>
    </CardFooter>
  </>
)

const OralReviewPreviewContent: React.FC<OralReviewTileContentProps> = ({ categoryId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={oralReviewPreviewQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { categoryId },
      })}
      isDataEmpty={preview => preview === null}
      noDataFallback={<NoReviewsContent />}
    >
      {preview =>
        preview.dueQuestionCount > 0 ? (
          <DueOralReviewsContent preview={preview} />
        ) : (
          <NoDueOralReviewsContent preview={preview} />
        )
      }
    </SuspenseQuery>
  )
}

type OralReviewPreviewProps = { preview: OralReviewPreview }

const DueOralReviewsContent: React.FC<OralReviewPreviewProps> = ({ preview }) => (
  <>
    <CardContent className="my-auto flex flex-col gap-2">
      <p>Do powtórki: {preview.dueQuestionCount}</p>
    </CardContent>
    <CardFooter className="*:flex-1">
      <Button
        variant="border-primary"
        render={
          <Link
            to="/ustny/powtorka"
            search={{ kategoria: preview.category?.id }}
          />
        }
      >
        Powtórz pytania
      </Button>
    </CardFooter>
  </>
)

const NoDueOralReviewsContent: React.FC<OralReviewPreviewProps> = ({ preview }) => {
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
