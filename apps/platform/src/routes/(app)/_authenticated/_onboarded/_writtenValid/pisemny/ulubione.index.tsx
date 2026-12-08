import {
  favoriteQuestionsInfiniteQueryOptions,
  favoritesPreviewQueryOptions,
  favoritesSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { FavoritesPage } from '~platform/features/favorites/FavoritesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/ulubione/',
)({
  loader: ({ context: { queryClient, session, selectedPath } }) => {
    const req = { params: { qualificationPathId: selectedPath.id }, query: {} }

    void Promise.all([
      queryClient.query(favoritesSessionQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.query(favoritesPreviewQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.infiniteQuery(
        favoriteQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, req),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Ulubione' },
  component: FavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione pytania' }) }),
})
