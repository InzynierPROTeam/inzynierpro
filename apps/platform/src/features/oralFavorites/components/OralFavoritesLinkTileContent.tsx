import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralFavoritesPreviewQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentSkeleton } from '~platform/features/learningSession/components/LatestSessionContent'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { noOralFavoritesMessage } from '../utils'

type OralFavoritesLinkTileContentProps = { categoryId?: OralQuestionCategoryId }

export const OralFavoritesLinkTileContent: React.FC<OralFavoritesLinkTileContentProps> = ({
  categoryId,
}) =>
  categoryId === undefined ? (
    <PathOralFavoritesLinkTileContent />
  ) : (
    <>
      <CardContent>
        <CardDescription>Przejrzyj pytania z tej kategorii oznaczone gwiazdką.</CardDescription>
      </CardContent>
      <CardFooter className="mt-auto *:flex-1">
        <Button
          nativeButton={false}
          render={
            <Link
              to="/ustny/kategoria/$id/ulubione"
              params={{ id: categoryId }}
            />
          }
        >
          Zobacz ulubione
        </Button>
      </CardFooter>
    </>
  )

const PathOralFavoritesLinkTileContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<SessionTileContentSkeleton actionLabel="Zobacz ulubione" />}>
      <SuspenseQuery
        options={oralFavoritesPreviewQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
        })}
        isDataEmpty={() => false}
      >
        {preview => (
          <>
            <CardContent className="flex flex-col gap-2">
              <p>Ulubione pytania: {preview.favoriteQuestionCount}</p>
              <CardDescription>
                {preview.favoriteQuestionCount > 0
                  ? 'Przejrzyj pytania oznaczone gwiazdką albo ucz się ich w sesji.'
                  : noOralFavoritesMessage}
              </CardDescription>
            </CardContent>
            <CardFooter className="mt-auto *:flex-1">
              <Button
                nativeButton={false}
                render={<Link to="/ustny/ulubione" />}
              >
                Zobacz ulubione
              </Button>
            </CardFooter>
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
