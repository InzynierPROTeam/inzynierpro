import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  documentQueryOptions,
  favoriteQuestionsInfiniteQueryOptions,
  favoritesPreviewQueryOptions,
  favoritesSessionQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { CategoryFavoritesPage } from '~platform/features/written/CategoryFavoritesPage'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/kategoria/$id/ulubione',
)({
  params: {
    parse: params => ({ id: Schema.decodeSync(ReferenceDocumentId)(params.id) }),
  },
  loader: ({ context: { queryClient, session, selectedPath }, params }) => {
    const req = {
      params: { qualificationPathId: selectedPath.id },
      query: { documentId: params.id },
    }

    void Promise.all([
      queryClient.query(
        documentQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id, documentId: params.id },
        }),
      ),
      queryClient.query(favoritesSessionQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.query(favoritesPreviewQueryOptions(apiHttpClient, session.user.id, req)),
      queryClient.infiniteQuery(
        favoriteQuestionsInfiniteQueryOptions(apiHttpClient, session.user.id, req),
      ),
    ]).catch(constVoid)
  },
  staticData: { backLabel: 'Ulubione z kategorii' },
  component: CategoryFavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione z kategorii' }) }),
})
