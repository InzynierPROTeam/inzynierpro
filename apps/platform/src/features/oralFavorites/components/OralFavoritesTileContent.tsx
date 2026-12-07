import type { OralFavoritesPreview } from '@inzpro/api-contracts/modules/oral-study/responses'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  oralFavoritesPreviewQueryOptions,
  oralFavoritesSessionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentSkeleton } from '~platform/features/learningSession/components/LatestSessionContent'
import { SessionProgress } from '~platform/features/learningSession/components/SessionProgress'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { ContinueOralSessionButton } from '~platform/features/oralSession/components/ContinueOralSessionButton'
import { apiHttpClient } from '~platform/lib/api-client'

type OralFavoritesTileContentProps = {
  categoryId?: OralQuestionCategoryId
}

export const OralFavoritesTileContent: React.FC<OralFavoritesTileContentProps> = ({
  categoryId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const req = { params: { qualificationPathId: selectedPath.id }, query: { categoryId } }

  return (
    <SuspenseQueryWrapper
      fallback={<SessionTileContentSkeleton actionLabel="Ucz się ulubionych" />}
    >
      <SuspenseQuery
        options={oralFavoritesSessionQueryOptions(apiHttpClient, user.id, req)}
        isDataEmpty={session => session === null}
        noDataFallback={
          <SuspenseQuery
            options={oralFavoritesPreviewQueryOptions(apiHttpClient, user.id, req)}
            isDataEmpty={preview => preview === null}
            noDataFallback={<NoOralFavoritesContent />}
          >
            {preview => <OralFavoritesPreviewContent preview={preview} />}
          </SuspenseQuery>
        }
      >
        {session => (
          <>
            <CardContent className="flex flex-col gap-2">
              <CardDescription>Dokończ sesję ulubionych</CardDescription>
              <SessionProgress progress={session.progress} />
            </CardContent>
            <CardFooter className="mt-auto *:flex-1">
              <ContinueOralSessionButton session={session}>
                Kontynuuj sesję
              </ContinueOralSessionButton>
            </CardFooter>
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type OralFavoritesPreviewContentProps = { preview: OralFavoritesPreview }

const OralFavoritesPreviewContent: React.FC<OralFavoritesPreviewContentProps> = ({ preview }) =>
  preview.settings !== null ? (
    <>
      <CardContent className="flex flex-col gap-2">
        <p>Ulubione pytania: {preview.favoriteQuestionCount}</p>
      </CardContent>
      <CardFooter className="mt-auto *:flex-1">
        <Button
          nativeButton={false}
          render={
            <Link
              to="/ustny/ulubione/start"
              search={{ kategoria: preview.category?.id }}
            />
          }
        >
          Ucz się ulubionych
        </Button>
      </CardFooter>
    </>
  ) : (
    <>
      <CardContent>
        <CardDescription>Oznacz pytanie gwiazdką, aby tu wróciło.</CardDescription>
      </CardContent>
      <CardFooter className="mt-auto *:flex-1">
        <Button disabled>Ucz się ulubionych</Button>
      </CardFooter>
    </>
  )

const NoOralFavoritesContent = () => (
  <>
    <CardContent>
      <CardDescription>Ulubione niedostępne.</CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button disabled>Ucz się ulubionych</Button>
    </CardFooter>
  </>
)
