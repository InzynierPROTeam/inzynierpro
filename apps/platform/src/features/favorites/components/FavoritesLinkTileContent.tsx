import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { favoritesPreviewQueryOptions } from '@inzpro/queries/modules/written-study/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { SessionTileContentSkeleton } from '~platform/features/learningSession/components/LatestSessionContent'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { noFavoritesMessage } from '../utils'

type FavoritesLinkTileContentProps = { documentId?: ReferenceDocumentId }

export const FavoritesLinkTileContent: React.FC<FavoritesLinkTileContentProps> = ({
  documentId,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<SessionTileContentSkeleton actionLabel="Zobacz ulubione" />}>
      <SuspenseQuery
        options={favoritesPreviewQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { documentId },
        })}
        isDataEmpty={preview => preview === null}
        noDataFallback={
          <CardContent>
            <CardDescription>Ulubione z tej kategorii nie są dostępne.</CardDescription>
          </CardContent>
        }
      >
        {preview => (
          <>
            <CardContent className="flex flex-col gap-2">
              <p>Ulubione pytania: {preview.favoriteQuestionCount}</p>
              <CardDescription>
                {preview.favoriteQuestionCount > 0
                  ? 'Przejrzyj pytania oznaczone gwiazdką albo ucz się ich w sesji.'
                  : noFavoritesMessage}
              </CardDescription>
            </CardContent>
            <CardFooter className="mt-auto *:flex-1">
              <Button
                nativeButton={false}
                render={
                  documentId === undefined ? (
                    <Link to="/nauka/ulubione" />
                  ) : (
                    <Link
                      to="/nauka/kategoria/$id/ulubione"
                      params={{ id: documentId }}
                    />
                  )
                }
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
